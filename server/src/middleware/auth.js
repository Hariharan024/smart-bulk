import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler } from "../lib/http.js";

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required");
  }

  let payload;
  try {
    payload = jwt.verify(header.slice(7), config.jwtSecret);
  } catch {
    throw new AppError(401, "Invalid or expired session. Please sign in again.");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { community: true },
  });

  if (!user) throw new AppError(401, "This account no longer exists.");
  req.user = user;
  next();
});

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "ADMIN") {
    return next(new AppError(403, "Administrator access required."));
  }
  next();
}
