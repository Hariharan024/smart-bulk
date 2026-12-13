import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const addressesRouter = Router();
addressesRouter.use(requireAuth);

const optionalText = (max) =>
  z
    .union([z.string().trim().max(max), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value === "" || value === null ? undefined : value));

const addressBody = z.object({
  label: optionalText(40),
  line1: z.string().trim().min(3, "Enter the address").max(160),
  line2: optionalText(160),
  city: optionalText(60),
  state: optionalText(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
  phone: optionalText(20),
  isDefault: z.boolean().optional(),
});

async function listAddresses(userId) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
}

async function makeDefault(userId, addressId) {
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
  ]);
}

addressesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ addresses: await listAddresses(req.user.id) });
  })
);

addressesRouter.post(
  "/",
  validate({ body: addressBody }),
  asyncHandler(async (req, res) => {
    const count = await prisma.address.count({ where: { userId: req.user.id } });
    const shouldDefault = req.body.isDefault === true || count === 0;

    if (shouldDefault) {
      await prisma.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    }

    await prisma.address.create({
      data: {
        userId: req.user.id,
        label: req.body.label || "Home",
        line1: req.body.line1,
        line2: req.body.line2,
        city: req.body.city || req.user.community?.city || "Chennai",
        state: req.body.state || req.user.community?.state || "Tamil Nadu",
        pincode: req.body.pincode,
        phone: req.body.phone || req.user.phone || null,
        isDefault: shouldDefault,
      },
    });

    res.status(201).json({ addresses: await listAddresses(req.user.id) });
  })
);

addressesRouter.patch(
  "/:id",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: addressBody.partial(),
  }),
  asyncHandler(async (req, res) => {
    const address = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address) throw new AppError(404, "Address not found.");

    if (req.body.isDefault === true) {
      await makeDefault(req.user.id, address.id);
    }

    const { isDefault, ...rest } = req.body;
    if (Object.keys(rest).length > 0) {
      await prisma.address.update({ where: { id: address.id }, data: rest });
    }

    res.json({ addresses: await listAddresses(req.user.id) });
  })
);

addressesRouter.delete(
  "/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const address = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address) throw new AppError(404, "Address not found.");

    await prisma.address.delete({ where: { id: address.id } });

    if (address.isDefault) {
      const next = await prisma.address.findFirst({
        where: { userId: req.user.id },
        orderBy: { createdAt: "asc" },
      });
      if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }

    res.json({ addresses: await listAddresses(req.user.id) });
  })
);

addressesRouter.post(
  "/:id/default",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const address = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address) throw new AppError(404, "Address not found.");

    await makeDefault(req.user.id, address.id);
    res.json({ addresses: await listAddresses(req.user.id) });
  })
);
