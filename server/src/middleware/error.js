import { Prisma } from "@prisma/client";
import { AppError } from "../lib/http.js";

export function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    return res
      .status(error.status)
      .json({ error: { message: error.message, details: error.details } });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const fields = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : "value";
      return res.status(409).json({
        error: { message: `A record with this ${fields} already exists.` },
      });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ error: { message: "Record not found." } });
    }
    if (error.code === "P2003") {
      return res.status(409).json({
        error: { message: "This record is still in use and cannot be removed." },
      });
    }
  }

  console.error("[api] unhandled error:", error);
  res.status(500).json({
    error: { message: "Something went wrong on the server. Please try again." },
  });
}
