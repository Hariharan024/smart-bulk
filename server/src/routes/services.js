import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const servicesRouter = Router();

const optionalText = (max) =>
  z
    .union([z.string().trim().max(max), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value === "" || value === null ? undefined : value));

servicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const { category } = req.query;
    const services = await prisma.serviceProvider.findMany({
      where: {
        active: true,
        ...(typeof category === "string" && category ? { category } : {}),
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    res.json({ services });
  })
);

const enquiryBody = z.object({
  contactPhone: z.string().trim().min(8).max(20),
  addressText: optionalText(240),
  preferredDate: optionalText(40),
  notes: optionalText(300),
});

servicesRouter.get(
  "/enquiries/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    const enquiries = await prisma.serviceEnquiry.findMany({
      where: { userId: req.user.id },
      include: { service: { select: { id: true, name: true, category: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ enquiries });
  })
);

servicesRouter.get(
  "/enquiries",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const enquiries = await prisma.serviceEnquiry.findMany({
      include: {
        service: { select: { id: true, name: true, category: true } },
        user: { select: { id: true, name: true, username: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ enquiries });
  })
);

servicesRouter.patch(
  "/enquiries/:id",
  requireAuth,
  requireAdmin,
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({
      status: z.enum(["NEW", "CONTACTED", "SCHEDULED", "CLOSED", "CANCELLED"]),
    }),
  }),
  asyncHandler(async (req, res) => {
    const enquiry = await prisma.serviceEnquiry
      .update({ where: { id: req.params.id }, data: { status: req.body.status } })
      .catch(() => null);
    if (!enquiry) throw new AppError(404, "Enquiry not found.");
    res.json({ enquiry });
  })
);

servicesRouter.post(
  "/:id/enquiries",
  requireAuth,
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: enquiryBody,
  }),
  asyncHandler(async (req, res) => {
    const service = await prisma.serviceProvider.findFirst({
      where: { id: req.params.id, active: true },
    });
    if (!service) throw new AppError(404, "Service not available.");

    const preferred = req.body.preferredDate ? new Date(req.body.preferredDate) : null;
    if (preferred && Number.isNaN(preferred.getTime())) {
      throw new AppError(400, "Enter a valid preferred date.");
    }

    const enquiry = await prisma.serviceEnquiry.create({
      data: {
        userId: req.user.id,
        serviceId: service.id,
        contactPhone: req.body.contactPhone,
        addressText: req.body.addressText || req.user.address || null,
        preferredDate: preferred,
        notes: req.body.notes || null,
      },
      include: { service: { select: { id: true, name: true, category: true } } },
    });

    res.status(201).json({ enquiry });
  })
);
