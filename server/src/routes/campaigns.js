import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

const campaignInclude = {
  product: {
    include: { category: { select: { id: true, name: true, slug: true, icon: true } } },
  },
  community: { select: { id: true, name: true, pinCode: true, area: true, city: true } },
  participants: { select: { id: true, userId: true, quantity: true, joinedAt: true } },
  quotations: {
    where: { status: "SELECTED" },
    include: { supplier: { select: { id: true, name: true } } },
  },
};

export function shapeCampaign(campaign, userId) {
  const totalQuantity = campaign.participants.reduce((sum, entry) => sum + entry.quantity, 0);
  const mine = campaign.participants.find((entry) => entry.userId === userId);
  const progress = campaign.targetQuantity
    ? Math.min(1, totalQuantity / campaign.targetQuantity)
    : 0;

  // Return a deliberate allow-list. Residents only need aggregate demand plus
  // their own quantity; participant user IDs and creator IDs stay private.
  return {
    id: campaign.id,
    code: campaign.code,
    title: campaign.title,
    description: campaign.description,
    productId: campaign.productId,
    communityId: campaign.communityId,
    targetQuantity: campaign.targetQuantity,
    unitPrice: campaign.unitPrice,
    status: campaign.status,
    deadline: campaign.deadline,
    createdAt: campaign.createdAt,
    updatedAt: campaign.updatedAt,
    product: campaign.product,
    community: campaign.community,
    participantCount: campaign.participants.length,
    totalQuantity,
    progress,
    joinedQuantity: mine ? mine.quantity : 0,
    isJoined: Boolean(mine),
    selectedQuotation: campaign.quotations?.[0] || null,
    shortfall: Math.max(0, campaign.targetQuantity - totalQuantity),
  };
}

function assertCanParticipate(campaign) {
  if (campaign.status === "ORDERED" || campaign.status === "CLOSED") {
    throw new AppError(400, "This campaign has already been ordered and is closed.");
  }
  if (campaign.status === "CANCELLED" || campaign.status === "DRAFT") {
    throw new AppError(400, "This campaign is not open for participation.");
  }
  if (new Date(campaign.deadline).getTime() < Date.now()) {
    throw new AppError(400, "This campaign has passed its deadline.");
  }
}

/**
 * Serialize campaign mutations that depend on pooled demand. PostgreSQL row
 * locks are held until the surrounding transaction commits, so concurrent
 * joins/leaves cannot each compute quorum from a stale participant set.
 */
async function lockCampaign(tx, campaignId) {
  await tx.$queryRaw`SELECT id FROM "Campaign" WHERE id = ${campaignId} FOR UPDATE`;
}

/**
 * Recompute OPEN <-> QUORUM_REACHED inside the caller's transaction. The
 * campaign row must already be locked by `lockCampaign`.
 */
async function refreshQuorum(tx, campaign) {
  const aggregate = await tx.campaignParticipant.aggregate({
    where: { campaignId: campaign.id },
    _sum: { quantity: true },
  });
  const total = aggregate._sum.quantity ?? 0;

  let nextStatus = campaign.status;
  if (total >= campaign.targetQuantity && campaign.status === "OPEN") nextStatus = "QUORUM_REACHED";
  if (total < campaign.targetQuantity && campaign.status === "QUORUM_REACHED") nextStatus = "OPEN";

  if (nextStatus !== campaign.status) {
    await tx.campaign.update({
      where: { id: campaign.id },
      data: { status: nextStatus },
    });
  }
}

campaignsRouter.get(
  "/",
  validate({
    query: z.object({
      status: z.enum(["OPEN", "QUORUM_REACHED", "ORDERED", "CLOSED"]).optional(),
      search: z.string().trim().max(80).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const where = {
      communityId: req.user.communityId || undefined,
      status: req.query.status || { in: ["OPEN", "QUORUM_REACHED", "ORDERED", "CLOSED"] },
      ...(req.query.search
        ? { title: { contains: req.query.search, mode: "insensitive" } }
        : {}),
    };

    if (!req.user.communityId && req.user.role !== "ADMIN") {
      throw new AppError(403, "Join a community before browsing bulk campaigns.");
    }

    const campaigns = await prisma.campaign.findMany({
      where,
      include: campaignInclude,
      orderBy: [{ status: "asc" }, { deadline: "asc" }],
    });

    res.json({ campaigns: campaigns.map((campaign) => shapeCampaign(campaign, req.user.id)) });
  })
);

campaignsRouter.get(
  "/:id",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: campaignInclude,
    });
    if (!campaign) throw new AppError(404, "Campaign not found.");

    if (
      req.user.role !== "ADMIN" &&
      campaign.communityId !== req.user.communityId
    ) {
      throw new AppError(403, "This campaign belongs to another community.");
    }

    res.json({ campaign: shapeCampaign(campaign, req.user.id) });
  })
);

campaignsRouter.get(
  "/:id/demand",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: campaignInclude,
    });
    if (!campaign) throw new AppError(404, "Campaign not found.");
    if (req.user.role !== "ADMIN" && campaign.communityId !== req.user.communityId) {
      throw new AppError(403, "This campaign belongs to another community.");
    }

    const shaped = shapeCampaign(campaign, req.user.id);
    res.json({
      demand: {
        campaignId: campaign.id,
        status: campaign.status,
        targetQuantity: campaign.targetQuantity,
        totalQuantity: shaped.totalQuantity,
        participantCount: shaped.participantCount,
        progress: shaped.progress,
        shortfall: shaped.shortfall,
      },
    });
  })
);

campaignsRouter.post(
  "/:id/join",
  validate({
    params: z.object({ id: z.string().min(1) }),
    body: z.object({ quantity: z.coerce.number().int().min(1).max(100) }),
  }),
  asyncHandler(async (req, res) => {
    const updated = await prisma.$transaction(async (tx) => {
      await lockCampaign(tx, req.params.id);
      const campaign = await tx.campaign.findUnique({
        where: { id: req.params.id },
        include: { community: true },
      });
      if (!campaign) throw new AppError(404, "Campaign not found.");

      if (req.user.role === "ADMIN" || !req.user.communityId) {
        throw new AppError(403, "Only residents can join a bulk campaign.");
      }
      if (campaign.communityId !== req.user.communityId) {
        throw new AppError(403, "This campaign is only open to residents of its community.");
      }

      assertCanParticipate(campaign);

      await tx.campaignParticipant.upsert({
        where: {
          campaignId_userId: { campaignId: campaign.id, userId: req.user.id },
        },
        update: { quantity: req.body.quantity },
        create: {
          campaignId: campaign.id,
          userId: req.user.id,
          quantity: req.body.quantity,
        },
      });

      await refreshQuorum(tx, campaign);

      return tx.campaign.findUnique({
        where: { id: campaign.id },
        include: campaignInclude,
      });
    });

    res.json({ campaign: shapeCampaign(updated, req.user.id) });
  })
);

campaignsRouter.delete(
  "/:id/join",
  validate({ params: z.object({ id: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const updated = await prisma.$transaction(async (tx) => {
      await lockCampaign(tx, req.params.id);
      const campaign = await tx.campaign.findUnique({ where: { id: req.params.id } });
      if (!campaign) throw new AppError(404, "Campaign not found.");
      if (campaign.status === "ORDERED" || campaign.status === "CLOSED") {
        throw new AppError(400, "You cannot leave a campaign that has already been ordered.");
      }

      const removed = await tx.campaignParticipant.deleteMany({
        where: { campaignId: campaign.id, userId: req.user.id },
      });
      if (removed.count === 0) throw new AppError(404, "You have not joined this campaign.");

      await refreshQuorum(tx, campaign);

      return tx.campaign.findUnique({
        where: { id: campaign.id },
        include: campaignInclude,
      });
    });

    res.json({ campaign: shapeCampaign(updated, req.user.id) });
  })
);
