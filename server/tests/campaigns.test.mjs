import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";
import { prisma } from "../src/lib/prisma.js";

let server;
let token;
let secondToken;
let campaign;
let residentUser;
let product;

const createdCampaignIds = [];

async function createPool(overrides = {}) {
  const pool = await prisma.campaign.create({
    data: {
      code: `TEST-${Date.now().toString(36).toUpperCase()}-${createdCampaignIds.length}`,
      title: "Automated test pool",
      description: "Isolated campaign created by the API test suite.",
      productId: product.id,
      communityId: residentUser.communityId,
      targetQuantity: 10,
      unitPrice: Number(product.price),
      status: "OPEN",
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdById: residentUser.id,
      ...overrides,
    },
  });
  createdCampaignIds.push(pool.id);
  return pool;
}

function joinPool(campaignId, quantity, authToken = token) {
  return request(server.base, `/api/campaigns/${campaignId}/join`, {
    method: "POST",
    token: authToken,
    body: { quantity },
  });
}

function leavePool(campaignId, authToken = token) {
  return request(server.base, `/api/campaigns/${campaignId}/join`, {
    method: "DELETE",
    token: authToken,
  });
}

before(async () => {
  server = await startServer();
  [token, secondToken] = await Promise.all([
    login(server.base, DEMO.secondResident.identifier, DEMO.secondResident.password),
    login(server.base, DEMO.resident.identifier, DEMO.resident.password),
  ]);

  [residentUser, product] = await Promise.all([
    prisma.user.findUnique({ where: { username: DEMO.secondResident.identifier } }),
    prisma.product.findFirst({ where: { active: true } }),
  ]);
  assert.ok(residentUser?.communityId, "seeded resident needs a community");
  assert.ok(product, "seeded catalogue needs a product");

  campaign = await createPool({
    title: "Automated test pool",
    description: "Isolated campaign created by the API test suite.",
  });
});

after(async () => {
  if (createdCampaignIds.length > 0) {
    await prisma.order.deleteMany({ where: { campaignId: { in: createdCampaignIds } } });
    await prisma.campaign.deleteMany({ where: { id: { in: createdCampaignIds } } });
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

test("resident campaign responses expose aggregates but not participant identities", async () => {
  const pool = await createPool({ title: "Privacy test pool" });
  await prisma.campaignParticipant.create({
    data: { campaignId: pool.id, userId: residentUser.id, quantity: 2 },
  });

  const detail = await request(server.base, `/api/campaigns/${pool.id}`, { token });
  assert.equal(detail.status, 200);
  assert.equal("participants" in detail.body.campaign, false);
  assert.equal("createdById" in detail.body.campaign, false);
  assert.equal(detail.body.campaign.participantCount, 1);
  assert.equal(detail.body.campaign.totalQuantity, 2);
  assert.equal(detail.body.campaign.joinedQuantity, 2);
  assert.equal(detail.body.campaign.isJoined, true);

  const list = await request(server.base, "/api/campaigns", { token });
  assert.equal(list.status, 200);
  const row = list.body.campaigns.find((entry) => entry.id === pool.id);
  assert.ok(row, "privacy pool should be listed");
  assert.equal("participants" in row, false);
  assert.equal("createdById" in row, false);
});

test("simultaneous joins and leaves keep quorum status consistent", async () => {
  const pool = await createPool({ title: "Quorum concurrency pool", targetQuantity: 10 });

  const joins = await Promise.all([joinPool(pool.id, 6, token), joinPool(pool.id, 4, secondToken)]);
  assert.deepEqual(
    joins.map((response) => response.status),
    [200, 200]
  );

  const participants = await prisma.campaignParticipant.findMany({
    where: { campaignId: pool.id },
  });
  assert.equal(participants.reduce((sum, entry) => sum + entry.quantity, 0), 10);

  const afterJoin = await prisma.campaign.findUnique({ where: { id: pool.id } });
  assert.equal(afterJoin.status, "QUORUM_REACHED");

  const leaves = await Promise.all([
    leavePool(pool.id, token),
    leavePool(pool.id, secondToken),
  ]);
  assert.deepEqual(
    leaves.map((response) => response.status),
    [200, 200]
  );

  const remaining = await prisma.campaignParticipant.count({ where: { campaignId: pool.id } });
  assert.equal(remaining, 0);

  const afterLeave = await prisma.campaign.findUnique({ where: { id: pool.id } });
  assert.equal(afterLeave.status, "OPEN");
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
