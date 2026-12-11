import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, AppError } from "../lib/http.js";
import { validate } from "../middleware/validate.js";

export const communitiesRouter = Router();

communitiesRouter.get(
  "/lookup",
  validate({
    query: z.object({ pinCode: z.string().trim().regex(/^\d{6}$/, "PIN code must be 6 digits") }),
  }),
  asyncHandler(async (req, res) => {
    const community = await prisma.community.findUnique({
      where: { pinCode: req.query.pinCode },
      select: {
        id: true,
        name: true,
        pinCode: true,
        area: true,
        city: true,
        state: true,
        _count: { select: { residents: true } },
      },
    });
    if (!community) {
      throw new AppError(404, `No community is registered with PIN code ${req.query.pinCode}.`);
    }
    res.json({ community });
  })
);
