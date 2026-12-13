import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";
import { prisma } from "../src/lib/prisma.js";

let server;
let token;
let campaign;

before(async () => {
  server = await startServer();
  token = await login(server.base, DEMO.secondResident.identifier, DEMO.secondResident.password);

  const [user, product] = await Promise.all([
    prisma.user.findUnique({ where: { username: DEMO.secondResident.identifier } }),
    prisma.product.findFirst({ where: { active: true } }),
  ]);
  assert.ok(user?.communityId, "seeded resident needs a community");
  assert.ok(product, "seeded catalogue needs a product");

  campaign = await prisma.campaign.create({
    data: {
      code: `TEST-${Date.now().toString(36).toUpperCase()}`,
      title: "Automated test pool",
      description: "Isolated campaign created by the API test suite.",
      productId: product.id,
      communityId: user.communityId,
      targetQuantity: 10,
      unitPrice: Number(product.price),
      status: "OPEN",
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdById: user.id,
    },
  });
});

after(async () => {
  if (campaign) {
    await prisma.campaignParticipant.deleteMany({ where: { campaignId: campaign.id } });
    await prisma.campaign.deleteMany({ where: { id: campaign.id } });
  }
  await server.close();
});

test("campaign list includes community pools with joined state", async () => {
  const response = await request(server.base, "/api/campaigns", { token });
  assert.equal(response.status, 200);

  const match = response.body.campaigns.find((row) => row.id === campaign.id);
  assert.ok(match, "new campaign should be listed");
  assert.equal(match.isJoined, false);
  assert.equal(match.joinedQuantity, 0);
  assert.equal(match.targetQuantity, 10);
  assert.equal(match.progress, 0);
});

test("join, update quantity and leave a pool", async () => {
  const joined = await request(server.base, `/api/campaigns/${campaign.id}/join`, {
    method: "POST",
    token,
    body: { quantity: 2 },
  });
  assert.equal(joined.status, 200);
  assert.equal(joined.body.campaign.isJoined, true);
  assert.equal(joined.body.campaign.joinedQuantity, 2);
  assert.equal(joined.body.campaign.totalQuantity, 2);
  assert.equal(joined.body.campaign.participantCount, 1);
  assert.equal(joined.body.campaign.progress, 0.2);

  const updated = await request(server.base, `/api/campaigns/${campaign.id}/join`, {
    method: "POST",
    token,
    body: { quantity: 4 },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.campaign.joinedQuantity, 4);
  assert.equal(updated.body.campaign.totalQuantity, 4);
  assert.equal(updated.body.campaign.participantCount, 1);

  const demand = await request(server.base, `/api/campaigns/${campaign.id}/demand`, { token });
  assert.equal(demand.status, 200);
  assert.equal(demand.body.demand.totalQuantity, 4);
  assert.equal(demand.body.demand.shortfall, 6);

  const left = await request(server.base, `/api/campaigns/${campaign.id}/join`, {
    method: "DELETE",
    token,
  });
  assert.equal(left.status, 200);
  assert.equal(left.body.campaign.isJoined, false);
  assert.equal(left.body.campaign.totalQuantity, 0);

  const leaveAgain = await request(server.base, `/api/campaigns/${campaign.id}/join`, {
    method: "DELETE",
    token,
  });
  assert.equal(leaveAgain.status, 404);
});

test("another community cannot join this pool", async () => {
  const outsider = await login(server.base, "arjun", "Resident@123");
  const response = await request(server.base, `/api/campaigns/${campaign.id}/join`, {
    method: "POST",
    token: outsider,
    body: { quantity: 1 },
  });
  assert.equal(response.status, 403);
});
