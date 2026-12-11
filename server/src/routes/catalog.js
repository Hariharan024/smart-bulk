import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, AppError } from "../lib/http.js";
import { validate } from "../middleware/validate.js";

export const catalogRouter = Router();

const listQuery = z.object({
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(60).default(30),
});

catalogRouter.get(
  "/categories",
  asyncHandler(async (req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: { where: { active: true } } } } },
    });
    res.json({ categories });
  })
);

catalogRouter.get(
  "/products",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { category, search, page, pageSize } = req.query;

    const where = {
      active: true,
      ...(category ? { category: { slug: category } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { brand: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true, icon: true } },
        },
        orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ items, total, page, pageSize, hasMore: page * pageSize < total });
  })
);

catalogRouter.get(
  "/products/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, active: true },
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
      },
    });
    if (!product) throw new AppError(404, "Product not found.");
    res.json({ product });
  })
);
