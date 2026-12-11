import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler, publicUser } from "../lib/http.js";
import { signToken, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const authRouter = Router();

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, "Username must be 3-30 letters, numbers or underscores");

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(160);
const password = z.string().min(8, "Use at least 8 characters").max(72);
const pinCode = z.string().trim().regex(/^\d{6}$/, "PIN code must be 6 digits");

function normalisePhone(value) {
  const digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const phone = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .transform(normalisePhone)
  .refine(
    (value) => /^[6-9]\d{9}$/.test(value),
    "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9"
  );

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80),
    username,
    email,
    password,
    confirmPassword: z.string(),
    phone,
    pinCode,
    address: z.string().trim().min(5, "Enter your delivery address").max(240),
    role: z.literal("RESIDENT").optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

authRouter.post(
  "/register",
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const {
      name,
      username: userName,
      email: emailAddress,
      password: rawPassword,
      phone: phoneNumber,
      pinCode: pin,
      address,
    } = req.body;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: emailAddress }, { username: userName }, { phone: phoneNumber }],
      },
      select: { email: true, username: true, phone: true },
    });
    if (existing) {
      if (existing.email === emailAddress) {
        throw new AppError(409, "An account with this email already exists.");
      }
      if (existing.username === userName) {
        throw new AppError(409, "This username is already taken.");
      }
      throw new AppError(409, "An account with this mobile number already exists.");
    }

    // Residents are grouped by PIN code. Reuse the community when it exists,
    // otherwise create it once for this PIN.
    const community = await prisma.community.upsert({
      where: { pinCode: pin },
      update: {},
      create: { pinCode: pin, name: `Community ${pin}` },
    });

    const user = await prisma.user.create({
      data: {
        name,
        username: userName,
        email: emailAddress,
        phone: phoneNumber,
        pinCode: pin,
        address,
        passwordHash: await bcrypt.hash(rawPassword, 10),
        role: "RESIDENT",
        communityId: community.id,
      },
      include: { community: true },
    });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(160).optional(),
    email: z.string().trim().min(1).max(160).optional(),
    password: z.string().min(1).max(72),
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: "Enter your username or email.",
    path: ["identifier"],
  });

authRouter.post(
  "/login",
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const identifier = (req.body.identifier || req.body.email || "").trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
      include: { community: true },
    });

    const valid = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false;
    if (!valid) throw new AppError(401, "Username, email or password is incorrect.");

    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: publicUser(req.user) });
  })
);

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(/^[0-9+\-\s]{7,15}$/).optional().nullable(),
  address: z.string().trim().max(240).optional().nullable(),
});

authRouter.patch(
  "/me",
  requireAuth,
  validate({ body: profileSchema }),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: req.body,
      include: { community: true },
    });
    res.json({ user: publicUser(user) });
  })
);

authRouter.patch(
  "/me/community",
  requireAuth,
  validate({ body: z.object({ pinCode }) }),
  asyncHandler(async (req, res) => {
    const community = await prisma.community.findUnique({
      where: { pinCode: req.body.pinCode },
    });
    if (!community) {
      throw new AppError(400, `No community is registered with PIN code ${req.body.pinCode}.`);
    }
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { communityId: community.id, pinCode: community.pinCode },
      include: { community: true },
    });
    res.json({ user: publicUser(user) });
  })
);
