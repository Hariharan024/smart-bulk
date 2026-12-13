import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { loadCart } from "../lib/cart.js";
import { AppError, asyncHandler, randomCode } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

const orderInclude = {
  items: true,
  payment: true,
  delivery: true,
  campaign: { select: { id: true, code: true, title: true } },
  community: { select: { id: true, name: true, pinCode: true } },
};

async function findOwnedOrder(orderId, user) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
  if (!order) throw new AppError(404, "Order not found.");
  if (order.userId !== user.id && user.role !== "ADMIN") {
    throw new AppError(403, "You do not have access to this order.");
  }
  return order;
}

ordersRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: orderInclude,
      orderBy: { placedAt: "desc" },
    });
    res.json({ orders });
  })
);

ordersRouter.get(
  "/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    res.json({ order: await findOwnedOrder(req.params.id, req.user) });
  })
);

const checkoutSchema = z.object({
  deliveryAddress: z.string().trim().min(6, "Enter a delivery address").max(240).optional(),
  notes: z.string().trim().max(300).optional(),
});

ordersRouter.post(
  "/",
  validate({ body: checkoutSchema }),
  asyncHandler(async (req, res) => {
    const cart = await loadCart(req.user.id);
    if (cart.items.length === 0) {
      throw new AppError(400, "Your cart is empty. Add a product before checking out.");
    }

    const inactive = cart.items.find((item) => !item.product.active);
    if (inactive) {
      throw new AppError(409, `${inactive.product.name} is no longer available. Please remove it.`);
    }

    const community = req.user.community;
    const defaultAddress = await prisma.address.findFirst({
      where: { userId: req.user.id, isDefault: true },
      orderBy: { createdAt: "asc" },
    });
    const fallbackAddress = defaultAddress
      ? [
          defaultAddress.line1,
          defaultAddress.line2,
          defaultAddress.city,
          defaultAddress.state,
          defaultAddress.pincode,
        ]
          .filter(Boolean)
          .join(", ")
      : [req.user.address, community?.name, community?.area, community?.city]
          .filter(Boolean)
          .join(", ");
    const deliveryAddress = req.body.deliveryAddress || fallbackAddress;

    const totalAmount = cart.items.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0
    );

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          code: randomCode("ORD"),
          userId: req.user.id,
          communityId: req.user.communityId,
          type: "INDIVIDUAL",
          status: "PENDING",
          paymentStatus: "UNPAID",
          totalAmount,
          deliveryAddress,
          notes: req.body.notes || null,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              name: item.product.name,
              unit: item.product.unit,
              unitPrice: item.product.price,
              quantity: item.quantity,
              lineTotal: Number(item.product.price) * item.quantity,
            })),
          },
          delivery: { create: { status: "PENDING" } },
        },
        include: orderInclude,
      });

      await tx.cartItem.deleteMany({ where: { userId: req.user.id } });
      return created;
    });

    res.status(201).json({ order });
  })
);

ordersRouter.post(
  "/:id/pay",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({
      method: z.enum(["SIMULATED_UPI", "SIMULATED_CARD", "CASH_ON_DELIVERY"]),
    }),
  }),
  asyncHandler(async (req, res) => {
    const order = await findOwnedOrder(req.params.id, req.user);

    if (order.status === "CANCELLED") {
      throw new AppError(400, "This order was cancelled and cannot be paid.");
    }
    if (order.paymentStatus === "PAID") {
      throw new AppError(409, "This order has already been paid.");
    }

    const method = req.body.method;
    const isCod = method === "CASH_ON_DELIVERY";

    const updated = await prisma.$transaction(async (tx) => {
      if (!isCod) {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: order.totalAmount,
            method,
            status: "PAID",
            reference: randomCode("PAY"),
          },
        });
      }
      return tx.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: method,
          paymentStatus: isCod ? "UNPAID" : "PAID",
          status: "CONFIRMED",
        },
        include: orderInclude,
      });
    });

    res.json({
      order: updated,
      message: isCod
        ? "Order confirmed. Pay in cash when it is delivered."
        : "Simulated payment approved. Your order is confirmed.",
    });
  })
);

ordersRouter.post(
  "/:id/cancel",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const order = await findOwnedOrder(req.params.id, req.user);

    if (["DELIVERED", "OUT_FOR_DELIVERY", "CANCELLED"].includes(order.status)) {
      throw new AppError(400, `A ${order.status.toLowerCase().replaceAll("_", " ")} order cannot be cancelled.`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (order.paymentStatus === "PAID") {
        await tx.payment.updateMany({
          where: { orderId: order.id },
          data: { status: "REFUNDED" },
        });
      }
      await tx.delivery.updateMany({
        where: { orderId: order.id },
        data: { status: "FAILED", trackingNote: "Order cancelled by resident" },
      });
      return tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus,
        },
        include: orderInclude,
      });
    });

    res.json({ order: updated });
  })
);
