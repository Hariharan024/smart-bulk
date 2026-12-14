import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler, randomCode } from "../lib/http.js";
import { campaignTransitionMessage, canTransitionCampaign } from "../lib/campaign-status.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const text = (max = 240) => z.string().trim().max(max);
const optionalText = (max = 240) => z.string().trim().max(max).optional().nullable();
const money = z.coerce.number().min(0).max(1_000_000);
const quantity = z.coerce.number().int().min(1).max(100_000);

const orderInclude = {
  user: { select: { id: true, name: true, email: true, phone: true } },
  community: { select: { id: true, name: true, pinCode: true } },
  items: true,
  payment: true,
  delivery: true,
  campaign: { select: { id: true, code: true, title: true } },
};

const adminCampaignInclude = {
  product: { select: { id: true, name: true, unit: true, price: true, imageEmoji: true } },
  community: { select: { id: true, name: true, pinCode: true } },
  participants: {
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { joinedAt: "asc" },
  },
  quotations: {
    include: { supplier: { select: { id: true, name: true, city: true, email: true } } },
    orderBy: { unitPrice: "asc" },
  },
  _count: { select: { orders: true } },
};

function shapeAdminCampaign(campaign) {
  const totalQuantity = campaign.participants.reduce((sum, entry) => sum + entry.quantity, 0);
  return {
    ...campaign,
    totalQuantity,
    participantCount: campaign.participants.length,
    progress: campaign.targetQuantity ? Math.min(1, totalQuantity / campaign.targetQuantity) : 0,
    shortfall: Math.max(0, campaign.targetQuantity - totalQuantity),
  };
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/analytics",
  asyncHandler(async (req, res) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      residentCount,
      communityCount,
      activeProducts,
      supplierCount,
      campaignCount,
      totalOrders,
      paidAgg,
      monthPaidAgg,
      pendingPayments,
      orderStatusGroups,
      campaignStatusGroups,
      topProducts,
      recentOrders,
      communities,
      campaignsForDemand,
      pendingQuotations,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "RESIDENT" } }),
      prisma.community.count(),
      prisma.product.count({ where: { active: true } }),
      prisma.supplier.count({ where: { active: true } }),
      prisma.campaign.count({ where: { status: { in: ["OPEN", "QUORUM_REACHED", "ORDERED"] } } }),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "PAID" } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { paymentStatus: "PAID", placedAt: { gte: monthStart } },
      }),
      prisma.order.count({ where: { paymentStatus: "UNPAID", status: { not: "CANCELLED" } } }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.campaign.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.orderItem.groupBy({
        by: ["name"],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 6,
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { placedAt: "desc" },
        include: {
          user: { select: { name: true } },
          community: { select: { name: true } },
        },
      }),
      prisma.community.findMany({
        select: { id: true, name: true, pinCode: true, _count: { select: { residents: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.campaign.findMany({
        where: { status: { in: ["OPEN", "QUORUM_REACHED"] } },
        select: {
          communityId: true,
          targetQuantity: true,
          participants: { select: { quantity: true } },
        },
      }),
      prisma.quotation.count({ where: { status: "SUBMITTED" } }),
    ]);

    const demandByCommunity = new Map();
    for (const campaign of campaignsForDemand) {
      const entry = demandByCommunity.get(campaign.communityId) || {
        communityId: campaign.communityId,
        quantity: 0,
        target: 0,
        campaigns: 0,
      };
      entry.quantity += campaign.participants.reduce((sum, p) => sum + p.quantity, 0);
      entry.target += campaign.targetQuantity;
      entry.campaigns += 1;
      demandByCommunity.set(campaign.communityId, entry);
    }
    const communityMap = new Map(communities.map((c) => [c.id, c.name]));

    const months = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push({
        key: `${date.getFullYear()}-${date.getMonth() + 1}`,
        label: date.toLocaleString("en-IN", { month: "short" }),
        start: date,
        revenue: 0,
      });
    }
    const paidOrders = await prisma.order.findMany({
      where: { paymentStatus: "PAID", placedAt: { gte: months[0].start } },
      select: { placedAt: true, totalAmount: true },
    });
    for (const order of paidOrders) {
      const key = `${order.placedAt.getFullYear()}-${order.placedAt.getMonth() + 1}`;
      const bucket = months.find((month) => month.key === key);
      if (bucket) bucket.revenue += Number(order.totalAmount);
    }

    res.json({
      kpis: {
        residents: residentCount,
        communities: communityCount,
        activeProducts,
        suppliers: supplierCount,
        activeCampaigns: campaignCount,
        totalOrders,
        pendingPayments,
        pendingQuotations,
        revenue: Number(paidAgg._sum.totalAmount || 0),
        revenueThisMonth: Number(monthPaidAgg._sum.totalAmount || 0),
      },
      orderStatus: orderStatusGroups.map((entry) => ({
        status: entry.status,
        count: entry._count._all,
      })),
      campaignStatus: campaignStatusGroups.map((entry) => ({
        status: entry.status,
        count: entry._count._all,
      })),
      topProducts: topProducts.map((entry) => ({
        name: entry.name,
        quantity: entry._sum.quantity || 0,
      })),
      revenueTrend: months.map(({ start, ...month }) => ({ ...month, revenue: Math.round(month.revenue) })),
      recentOrders,
      communityDemand: [...demandByCommunity.values()].map((entry) => ({
        ...entry,
        communityName: communityMap.get(entry.communityId) || "Unknown",
      })),
    });
  })
);

/* ------------------------------------------------------------------ */
/* Communities                                                         */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/communities",
  asyncHandler(async (req, res) => {
    const communities = await prisma.community.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { residents: true, campaigns: true, orders: true } },
      },
    });
    res.json({ communities });
  })
);

const communityBody = z.object({
  name: text(80).min(2),
  pinCode: z.string().trim().regex(/^\d{6}$/, "PIN code must be 6 digits"),
  area: optionalText(120),
  city: text(60).optional(),
  state: text(60).optional(),
});

adminRouter.post(
  "/communities",
  validate({ body: communityBody }),
  asyncHandler(async (req, res) => {
    const community = await prisma.community.create({ data: req.body });
    res.status(201).json({ community });
  })
);

adminRouter.patch(
  "/communities/:id",
  validate({ params: z.object({ id: z.string().min(1) }), body: communityBody.partial() }),
  asyncHandler(async (req, res) => {
    const community = await prisma.community.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ community });
  })
);

adminRouter.delete(
  "/communities/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const counts = await prisma.community.findUnique({
      where: { id: req.params.id },
      select: { _count: { select: { residents: true, campaigns: true, orders: true } } },
    });
    if (!counts) throw new AppError(404, "Community not found.");
    const { residents, campaigns, orders } = counts._count;
    if (residents || campaigns || orders) {
      throw new AppError(409, "Move or remove this community's residents and campaigns first.");
    }
    await prisma.community.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Residents                                                           */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/residents",
  validate({
    query: z.object({
      communityId: z.string().optional(),
      search: z.string().trim().max(80).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const residents = await prisma.user.findMany({
      where: {
        role: "RESIDENT",
        ...(req.query.communityId ? { communityId: req.query.communityId } : {}),
        ...(req.query.search
          ? {
              OR: [
                { name: { contains: req.query.search, mode: "insensitive" } },
                { username: { contains: req.query.search, mode: "insensitive" } },
                { email: { contains: req.query.search, mode: "insensitive" } },
                { phone: { contains: req.query.search } },
                { pinCode: { contains: req.query.search } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        address: true,
        pinCode: true,
        role: true,
        createdAt: true,
        community: { select: { id: true, name: true, pinCode: true } },
        _count: { select: { orders: true, participations: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ residents });
  })
);

adminRouter.patch(
  "/residents/:id",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({
      name: text(80).min(2).optional(),
      phone: optionalText(20),
      address: optionalText(240),
      communityId: z.string().min(1).nullable().optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const data = { ...req.body };

    // Keep the resident's stored PIN in step with the selected community.
    if (req.body.communityId !== undefined) {
      if (req.body.communityId === null) {
        data.pinCode = null;
      } else {
        const community = await prisma.community.findUnique({
          where: { id: req.body.communityId },
          select: { pinCode: true },
        });
        if (!community) throw new AppError(404, "Community not found.");
        data.pinCode = community.pinCode;
      }
    }

    const resident = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        address: true,
        pinCode: true,
        community: { select: { id: true, name: true, pinCode: true } },
      },
    });
    res.json({ resident });
  })
);

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/categories",
  asyncHandler(async (req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories });
  })
);

const categoryBody = z.object({
  name: text(60).min(2),
  slug: text(60).optional(),
  description: optionalText(240),
  icon: text(8).optional(),
});

adminRouter.post(
  "/categories",
  validate({ body: categoryBody }),
  asyncHandler(async (req, res) => {
    const { name, slug, ...rest } = req.body;
    const category = await prisma.category.create({
      data: { name, slug: slug || slugify(name), ...rest },
    });
    res.status(201).json({ category });
  })
);

adminRouter.patch(
  "/categories/:id",
  validate({ params: z.object({ id: z.string().min(1) }), body: categoryBody.partial() }),
  asyncHandler(async (req, res) => {
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ category });
  })
);

adminRouter.delete(
  "/categories/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const products = await prisma.product.count({ where: { categoryId: req.params.id } });
    if (products > 0) {
      throw new AppError(409, "This category still has products. Move or remove them first.");
    }
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/products",
  validate({
    query: z.object({
      search: z.string().trim().max(80).optional(),
      categoryId: z.string().optional(),
      includeInactive: z.enum(["true", "false"]).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const products = await prisma.product.findMany({
      where: {
        ...(req.query.includeInactive === "true" ? {} : { active: true }),
        ...(req.query.categoryId ? { categoryId: req.query.categoryId } : {}),
        ...(req.query.search
          ? {
              OR: [
                { name: { contains: req.query.search, mode: "insensitive" } },
                { brand: { contains: req.query.search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ products });
  })
);

const productBody = z.object({
  name: text(120).min(2),
  description: optionalText(600),
  brand: optionalText(80),
  unit: text(40).min(1),
  price: money,
  mrp: money.optional().nullable(),
  imageEmoji: text(8).optional(),
  imageUrl: optionalText(500),
  categoryId: z.string().min(1),
  active: z.boolean().optional(),
});

adminRouter.post(
  "/products",
  validate({ body: productBody }),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.create({
      data: req.body,
      include: { category: { select: { id: true, name: true } } },
    });
    res.status(201).json({ product });
  })
);

adminRouter.patch(
  "/products/:id",
  validate({ params: z.object({ id: z.string().min(1) }), body: productBody.partial() }),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: req.body,
      include: { category: { select: { id: true, name: true } } },
    });
    res.json({ product });
  })
);

adminRouter.delete(
  "/products/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    // Products referenced by orders or campaigns are archived instead of deleted
    // so historical orders keep their snapshots.
    const [orderItems, campaigns] = await Promise.all([
      prisma.orderItem.count({ where: { productId: req.params.id } }),
      prisma.campaign.count({ where: { productId: req.params.id } }),
    ]);
    if (orderItems || campaigns) {
      const product = await prisma.product.update({
        where: { id: req.params.id },
        data: { active: false },
      });
      return res.json({ product, archived: true });
    }
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Suppliers                                                           */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/suppliers",
  asyncHandler(async (req, res) => {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { quotations: true } } },
    });
    res.json({ suppliers });
  })
);

const supplierBody = z.object({
  name: text(120).min(2),
  contactName: optionalText(80),
  email: z.string().trim().email().max(160).optional().nullable(),
  phone: optionalText(20),
  city: optionalText(80),
  active: z.boolean().optional(),
});

adminRouter.post(
  "/suppliers",
  validate({ body: supplierBody }),
  asyncHandler(async (req, res) => {
    const supplier = await prisma.supplier.create({ data: req.body });
    res.status(201).json({ supplier });
  })
);

adminRouter.patch(
  "/suppliers/:id",
  validate({ params: z.object({ id: z.string().min(1) }), body: supplierBody.partial() }),
  asyncHandler(async (req, res) => {
    const supplier = await prisma.supplier.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json({ supplier });
  })
);

adminRouter.delete(
  "/suppliers/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const quotations = await prisma.quotation.count({ where: { supplierId: req.params.id } });
    if (quotations > 0) {
      const supplier = await prisma.supplier.update({
        where: { id: req.params.id },
        data: { active: false },
      });
      return res.json({ supplier, archived: true });
    }
    await prisma.supplier.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Campaigns                                                           */
/* ------------------------------------------------------------------ */

async function assertProductAvailable(productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, active: true },
  });
  if (!product) throw new AppError(422, "Choose a valid product for this campaign.");
  if (!product.active) {
    throw new AppError(422, "This product is archived. Choose an active product.");
  }
  return product;
}

async function assertCommunityExists(communityId) {
  const community = await prisma.community.findUnique({
    where: { id: communityId },
    select: { id: true },
  });
  if (!community) throw new AppError(422, "Choose a valid community for this campaign.");
  return community;
}

/**
 * Serialize quotation selection and campaign status changes against the same
 * campaign row. The lock is held until the surrounding transaction commits.
 */
async function lockCampaign(tx, campaignId) {
  await tx.$queryRaw`SELECT id FROM "Campaign" WHERE id = ${campaignId} FOR UPDATE`;
}

/**
 * Everything a campaign needs before it can accept resident joins. Called when
 * publishing a draft or reopening a closed campaign, and evaluated against the
 * values that will exist after the PATCH is applied.
 */
async function assertCampaignCanOpen(campaign, deadline) {
  if (!campaign.title || campaign.title.trim().length < 4) {
    throw new AppError(422, "Add a campaign title of at least 4 characters before opening it.");
  }
  if (!campaign.productId || !campaign.communityId) {
    throw new AppError(422, "Choose a product and community before opening this campaign.");
  }
  if (!Number.isInteger(campaign.targetQuantity) || campaign.targetQuantity < 1) {
    throw new AppError(422, "Set a target quantity of at least 1 before opening this campaign.");
  }
  if (campaign.unitPrice == null || Number(campaign.unitPrice) < 0) {
    throw new AppError(422, "Set a valid unit price before opening this campaign.");
  }
  if (
    !(deadline instanceof Date) ||
    Number.isNaN(deadline.getTime()) ||
    deadline.getTime() <= Date.now()
  ) {
    throw new AppError(422, "Set a future deadline before opening this campaign.");
  }
  await assertProductAvailable(campaign.productId);
  await assertCommunityExists(campaign.communityId);
}

adminRouter.get(
  "/campaigns",
  asyncHandler(async (req, res) => {
    const campaigns = await prisma.campaign.findMany({
      include: adminCampaignInclude,
      orderBy: { createdAt: "desc" },
    });
    res.json({ campaigns: campaigns.map(shapeAdminCampaign) });
  })
);

adminRouter.get(
  "/campaigns/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: adminCampaignInclude,
    });
    if (!campaign) throw new AppError(404, "Campaign not found.");
    res.json({ campaign: shapeAdminCampaign(campaign) });
  })
);

const campaignBody = z.object({
  title: text(140).min(4),
  description: optionalText(600),
  productId: z.string().min(1),
  communityId: z.string().min(1),
  targetQuantity: quantity,
  unitPrice: money,
  deadline: z.coerce.date(),
  status: z.enum(["DRAFT", "OPEN"]).optional(),
});

adminRouter.post(
  "/campaigns",
  validate({ body: campaignBody }),
  asyncHandler(async (req, res) => {
    if (req.body.deadline.getTime() <= Date.now()) {
      throw new AppError(422, "The campaign deadline must be in the future.");
    }
    await assertProductAvailable(req.body.productId);
    await assertCommunityExists(req.body.communityId);
    const campaign = await prisma.campaign.create({
      data: {
        ...req.body,
        code: randomCode("CMP"),
        createdById: req.user.id,
      },
      include: adminCampaignInclude,
    });
    res.status(201).json({ campaign: shapeAdminCampaign(campaign) });
  })
);

adminRouter.patch(
  "/campaigns/:id",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: campaignBody.partial().omit({ status: true }).extend({
      status: z.enum(["DRAFT", "OPEN", "QUORUM_REACHED", "ORDERED", "CLOSED", "CANCELLED"]).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const existing = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { participants: true, orders: true } } },
    });
    if (!existing) throw new AppError(404, "Campaign not found.");
    if (
      ["ORDERED", "CLOSED"].includes(existing.status) &&
      (req.body.targetQuantity !== undefined || req.body.unitPrice !== undefined)
    ) {
      throw new AppError(400, "An ordered or closed campaign's quantity and price are locked.");
    }

    const changingProduct = req.body.productId !== undefined && req.body.productId !== existing.productId;
    const changingCommunity =
      req.body.communityId !== undefined && req.body.communityId !== existing.communityId;
    if ((changingProduct || changingCommunity) && existing._count.participants > 0) {
      throw new AppError(
        400,
        "The product and community cannot change after residents have joined this campaign."
      );
    }
    if (changingProduct) await assertProductAvailable(req.body.productId);
    if (changingCommunity) await assertCommunityExists(req.body.communityId);

    if (req.body.deadline) {
      const unchanged = req.body.deadline.getTime() === existing.deadline.getTime();
      // Editing other fields on an expired campaign must stay possible, so an
      // unchanged past deadline is accepted. A new deadline must be in the future.
      if (!unchanged && req.body.deadline.getTime() <= Date.now()) {
        throw new AppError(422, "The campaign deadline must be in the future.");
      }
    }

    if (req.body.status !== undefined && req.body.status !== existing.status) {
      if (!canTransitionCampaign(existing.status, req.body.status)) {
        throw new AppError(400, campaignTransitionMessage(existing.status, req.body.status));
      }
      if (req.body.status === "OPEN" && existing._count.orders > 0) {
        throw new AppError(409, "A campaign with existing orders cannot be reopened.");
      }
      if (req.body.status === "OPEN") {
        await assertCampaignCanOpen(
          { ...existing, ...req.body },
          req.body.deadline ?? existing.deadline
        );
      }
    }

    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data: req.body,
      include: adminCampaignInclude,
    });
    res.json({ campaign: shapeAdminCampaign(campaign) });
  })
);

adminRouter.delete(
  "/campaigns/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.count({ where: { campaignId: req.params.id } });
    if (orders > 0) {
      throw new AppError(409, "This campaign already has orders and cannot be deleted.");
    }
    await prisma.campaign.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

/* ------------------------------------------------------------------ */
/* Quotations                                                          */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/campaigns/:id/quotations",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: { quotations: { include: { supplier: true }, orderBy: { unitPrice: "asc" } } },
    });
    if (!campaign) throw new AppError(404, "Campaign not found.");
    res.json({ campaign: { id: campaign.id, title: campaign.title, status: campaign.status }, quotations: campaign.quotations });
  })
);

const quotationBody = z.object({
  supplierId: z.string().min(1),
  unitPrice: money,
  leadTimeDays: z.coerce.number().int().min(0).max(365),
  validUntil: z.coerce.date().optional().nullable(),
  notes: optionalText(400),
});

adminRouter.post(
  "/campaigns/:id/quotations",
  validate({ params: z.object({ id: z.string().min(1) }), body: quotationBody }),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findUnique({ where: { id: req.params.id } });
    if (!campaign) throw new AppError(404, "Campaign not found.");
    if (["ORDERED", "CLOSED", "CANCELLED"].includes(campaign.status)) {
      throw new AppError(400, "Quotations cannot be added to a closed campaign.");
    }

    const quotation = await prisma.quotation.upsert({
      where: {
        campaignId_supplierId: {
          campaignId: campaign.id,
          supplierId: req.body.supplierId,
        },
      },
      update: {
        unitPrice: req.body.unitPrice,
        leadTimeDays: req.body.leadTimeDays,
        validUntil: req.body.validUntil || null,
        notes: req.body.notes || null,
        status: "SUBMITTED",
      },
      create: { campaignId: campaign.id, ...req.body },
      include: { supplier: true },
    });
    res.status(201).json({ quotation });
  })
);

adminRouter.delete(
  "/quotations/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation) throw new AppError(404, "Quotation not found.");
    if (quotation.status === "SELECTED") {
      throw new AppError(400, "The selected quotation cannot be removed.");
    }
    await prisma.quotation.delete({ where: { id: quotation.id } });
    res.json({ ok: true });
  })
);

adminRouter.post(
  "/quotations/:id/select",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const result = await prisma.$transaction(async (tx) => {
      const quotation = await tx.quotation.findUnique({
        where: { id: req.params.id },
        include: { supplier: true },
      });
      if (!quotation) throw new AppError(404, "Quotation not found.");

      // Serialize every selection for this campaign. Without the row lock two
      // concurrent requests can both observe SUBMITTED and create duplicate
      // bulk orders; the loser re-reads ORDERED after the winner commits.
      await lockCampaign(tx, quotation.campaignId);

      const campaign = await tx.campaign.findUnique({
        where: { id: quotation.campaignId },
        include: {
          product: true,
          community: true,
          participants: { include: { user: true } },
        },
      });
      if (!campaign) throw new AppError(404, "Campaign not found.");
      if (campaign.status === "DRAFT") {
        throw new AppError(400, "Draft campaigns cannot select a quotation.");
      }
      if (["ORDERED", "CLOSED", "CANCELLED"].includes(campaign.status)) {
        throw new AppError(400, "This campaign is already closed.");
      }
      if (campaign.participants.length === 0) {
        throw new AppError(400, "No residents have joined this campaign yet.");
      }

      const existingOrders = await tx.order.count({ where: { campaignId: campaign.id } });
      if (existingOrders > 0) {
        throw new AppError(409, "Orders already exist for this campaign.");
      }

      await tx.quotation.updateMany({
        where: { campaignId: campaign.id },
        data: { status: "REJECTED" },
      });
      await tx.quotation.update({
        where: { id: quotation.id },
        data: { status: "SELECTED" },
      });
      await tx.campaign.update({
        where: { id: campaign.id },
        data: { status: "ORDERED", unitPrice: quotation.unitPrice },
      });

      const unitPrice = Number(quotation.unitPrice);
      const createdOrders = [];

      for (const participant of campaign.participants) {
        const lineTotal = Math.round(unitPrice * participant.quantity * 100) / 100;
        const address =
          participant.user.address ||
          [campaign.community.name, campaign.community.area, campaign.community.city]
            .filter(Boolean)
            .join(", ");

        const order = await tx.order.create({
          data: {
            code: randomCode("BLK"),
            userId: participant.userId,
            communityId: campaign.communityId,
            type: "BULK",
            status: "PENDING",
            paymentStatus: "UNPAID",
            totalAmount: lineTotal,
            deliveryAddress: address,
            campaignId: campaign.id,
            items: {
              create: {
                productId: campaign.productId,
                name: campaign.product.name,
                unit: campaign.product.unit,
                unitPrice,
                quantity: participant.quantity,
                lineTotal,
              },
            },
            delivery: { create: { status: "PENDING" } },
          },
          include: orderInclude,
        });
        createdOrders.push(order);
      }

      return { quotation, orders: createdOrders };
    });

    res.json({
      quotation: result.quotation,
      ordersCreated: result.orders.length,
      orders: result.orders,
      message: `Quotation selected. ${result.orders.length} bulk order(s) created.`,
    });
  })
);

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/orders",
  validate({
    query: z.object({
      status: z.string().optional(),
      type: z.enum(["INDIVIDUAL", "BULK"]).optional(),
      communityId: z.string().optional(),
      search: z.string().trim().max(80).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { status, type, communityId, search } = req.query;
    const orders = await prisma.order.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(type ? { type } : {}),
        ...(communityId ? { communityId } : {}),
        ...(search
          ? {
              OR: [
                { code: { contains: search, mode: "insensitive" } },
                { user: { name: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: orderInclude,
      orderBy: { placedAt: "desc" },
      take: 200,
    });
    res.json({ orders });
  })
);

adminRouter.patch(
  "/orders/:id",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({
      status: z
        .enum([
          "PENDING",
          "CONFIRMED",
          "PREPARING",
          "READY_FOR_DELIVERY",
          "OUT_FOR_DELIVERY",
          "DELIVERED",
          "CANCELLED",
        ])
        .optional(),
      paymentStatus: z.enum(["UNPAID", "PAID", "REFUNDED"]).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { payment: true, delivery: true },
    });
    if (!order) throw new AppError(404, "Order not found.");

    const updated = await prisma.$transaction(async (tx) => {
      if (req.body.paymentStatus === "PAID" && !order.payment) {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: order.totalAmount,
            method: order.paymentMethod || "SIMULATED_UPI",
            status: "PAID",
            reference: randomCode("PAY"),
          },
        });
      }
      if (req.body.paymentStatus === "REFUNDED") {
        await tx.payment.updateMany({
          where: { orderId: order.id },
          data: { status: "REFUNDED" },
        });
      }
      if (req.body.status === "DELIVERED") {
        await tx.delivery.updateMany({
          where: { orderId: order.id },
          data: { status: "DELIVERED", deliveredAt: new Date() },
        });
      }
      if (req.body.status === "OUT_FOR_DELIVERY") {
        await tx.delivery.updateMany({
          where: { orderId: order.id },
          data: { status: "OUT_FOR_DELIVERY" },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: req.body,
        include: orderInclude,
      });
    });

    res.json({ order: updated });
  })
);

/* ------------------------------------------------------------------ */
/* Deliveries                                                          */
/* ------------------------------------------------------------------ */

adminRouter.get(
  "/deliveries",
  validate({ query: z.object({ status: z.string().optional() }) }),
  asyncHandler(async (req, res) => {
    const deliveries = await prisma.delivery.findMany({
      where: req.query.status ? { status: req.query.status } : {},
      include: {
        order: {
          select: {
            id: true,
            code: true,
            type: true,
            totalAmount: true,
            deliveryAddress: true,
            status: true,
            user: { select: { name: true, phone: true } },
            community: { select: { name: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });
    res.json({ deliveries });
  })
);

adminRouter.patch(
  "/deliveries/:id",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({
      status: z.enum(["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED"]).optional(),
      agentName: optionalText(80),
      trackingNote: optionalText(240),
    }),
  }),
  asyncHandler(async (req, res) => {
    const delivery = await prisma.delivery.findUnique({ where: { id: req.params.id } });
    if (!delivery) throw new AppError(404, "Delivery not found.");

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.delivery.update({
        where: { id: delivery.id },
        data: {
          ...req.body,
          ...(req.body.status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
        },
        include: {
          order: {
            select: {
              id: true,
              code: true,
              type: true,
              totalAmount: true,
              deliveryAddress: true,
              status: true,
              user: { select: { name: true, phone: true } },
              community: { select: { name: true } },
            },
          },
        },
      });

      if (req.body.status === "OUT_FOR_DELIVERY") {
        await tx.order.update({
          where: { id: delivery.orderId },
          data: { status: "OUT_FOR_DELIVERY" },
        });
      }
      if (req.body.status === "DELIVERED") {
        await tx.order.update({
          where: { id: delivery.orderId },
          data: { status: "DELIVERED" },
        });
      }

      return record;
    });

    res.json({ delivery: updated });
  })
);
