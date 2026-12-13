import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, AppError } from "../lib/http.js";
import { validate } from "../middleware/validate.js";

export const catalogRouter = Router();

const listQuery = z.object({
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().min(0).max(1000000).optional(),
  maxPrice: z.coerce.number().min(0).max(1000000).optional(),
  sort: z.enum(["relevance", "price_asc", "price_desc", "name", "newest"]).default("relevance"),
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
    const { category, search, brand, minPrice, maxPrice, sort, page, pageSize } = req.query;

    const where = {
      active: true,
      ...(category ? { category: { slug: category } } : {}),
      ...(brand ? { brand: { contains: brand, mode: "insensitive" } } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            price: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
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

    const orderBy =
      sort === "price_asc"
        ? [{ price: "asc" }, { name: "asc" }]
        : sort === "price_desc"
          ? [{ price: "desc" }, { name: "asc" }]
          : sort === "name"
            ? [{ name: "asc" }]
            : sort === "newest"
              ? [{ createdAt: "desc" }]
              : [{ category: { name: "asc" } }, { name: "asc" }];

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true, icon: true } },
        },
        orderBy,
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
