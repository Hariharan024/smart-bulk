import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { loadCart } from "../lib/cart.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const cartRouter = Router();
cartRouter.use(requireAuth);

cartRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ cart: await loadCart(req.user.id) });
  })
);

cartRouter.post(
  "/",
  validate({
    body: z.object({
      productId: z.string().min(1),
      quantity: z.coerce.number().int().min(1).max(99).default(1),
    }),
  }),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: { id: req.body.productId, active: true },
    });
    if (!product) throw new AppError(404, "Product not available.");

    const existing = await prisma.cartItem.findUnique({
      where: {
        userId_productId: { userId: req.user.id, productId: product.id },
      },
    });

    const quantity = Math.min(99, (existing?.quantity || 0) + req.body.quantity);

    await prisma.cartItem.upsert({
      where: {
        userId_productId: { userId: req.user.id, productId: product.id },
      },
      update: { quantity },
      create: { userId: req.user.id, productId: product.id, quantity },
    });

    res.status(201).json({ cart: await loadCart(req.user.id) });
  })
);

cartRouter.patch(
  "/:itemId",
  validate({
    params: z.object({ itemId: z.string().min(1) }),
    body: z.object({ quantity: z.coerce.number().int().min(1).max(99) }),
  }),
  asyncHandler(async (req, res) => {
    const item = await prisma.cartItem.findFirst({
      where: { id: req.params.itemId, userId: req.user.id },
    });
    if (!item) throw new AppError(404, "Cart item not found.");

    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: req.body.quantity },
    });

    res.json({ cart: await loadCart(req.user.id) });
  })
);

cartRouter.delete(
  "/:itemId",
  validate({ params: z.object({ itemId: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const result = await prisma.cartItem.deleteMany({
      where: { id: req.params.itemId, userId: req.user.id },
    });
    if (result.count === 0) throw new AppError(404, "Cart item not found.");
    res.json({ cart: await loadCart(req.user.id) });
  })
);

cartRouter.delete(
  "/",
  asyncHandler(async (req, res) => {
    await prisma.cartItem.deleteMany({ where: { userId: req.user.id } });
    res.json({ cart: await loadCart(req.user.id) });
  })
);
