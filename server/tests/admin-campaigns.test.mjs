import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";
import { prisma } from "../src/lib/prisma.js";

let server;
let adminToken;
let residentToken;
let secondResidentToken;
let community;
let otherCommunity;
let product;
let creator;
let supplier;
let secondSupplier;
let residentUser;
let extraProduct;
let createdCategoryId;

const createdCampaignIds = [];
const createdProductIds = [];
const createdSupplierIds = [];

const future = () => new Date(Date.now() + 7 * 864e5);
const past = () => new Date(Date.now() - 7 * 864e5);

let sequence = 0;
function code(prefix = "TST") {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${sequence}`;
}

async function createCampaign(overrides = {}) {
  const campaign = await prisma.campaign.create({
    data: {
      code: code(),
      title: "Admin policy test campaign",
      description: "Isolated campaign created by the admin campaign test suite.",
      productId: product.id,
      communityId: community.id,
      targetQuantity: 10,
      unitPrice: 100,
      status: "OPEN",
      deadline: future(),
      createdById: creator.id,
      ...overrides,
    },
  });
  createdCampaignIds.push(campaign.id);
  return campaign;
}

function patchCampaign(id, body, token = adminToken) {
  return request(server.base, `/api/admin/campaigns/${id}`, {
    method: "PATCH",
    token,
    body,
  });
}

function selectQuotation(id, token = adminToken) {
  return request(server.base, `/api/admin/quotations/${id}/select`, {
    method: "POST",
    token,
  });
}

async function createQuotation(campaignId, supplierId, unitPrice = 100) {
  const response = await request(server.base, `/api/admin/campaigns/${campaignId}/quotations`, {
    method: "POST",
    token: adminToken,
    body: { supplierId, unitPrice, leadTimeDays: 2 },
  });
  assert.equal(response.status, 201);
  return response.body.quotation;
}

async function createCampaignOrder(campaign, user, quantity = 1) {
  const product = await prisma.product.findUnique({ where: { id: campaign.productId } });
  const unitPrice = Number(campaign.unitPrice);
  const lineTotal = Math.round(unitPrice * quantity * 100) / 100;

  return prisma.order.create({
    data: {
      code: code("ORD"),
      userId: user.id,
      communityId: campaign.communityId,
      type: "BULK",
      status: "PENDING",
      paymentStatus: "UNPAID",
      totalAmount: lineTotal,
      deliveryAddress: user.address || "Test delivery address",
      campaignId: campaign.id,
      items: {
        create: {
          productId: campaign.productId,
          name: product?.name || "Test product",
          unit: product?.unit || "unit",
          unitPrice,
          quantity,
          lineTotal,
        },
      },
      delivery: { create: { status: "PENDING" } },
    },
  });
}

before(async () => {
  server = await startServer();
  [adminToken, residentToken, secondResidentToken] = await Promise.all([
    login(server.base, DEMO.admin.identifier, DEMO.admin.password),
    login(server.base, DEMO.resident.identifier, DEMO.resident.password),
    login(server.base, DEMO.secondResident.identifier, DEMO.secondResident.password),
  ]);

  [community, otherCommunity, product, creator, supplier, residentUser] = await Promise.all([
    prisma.community.findFirst(),
    prisma.community.findFirst({ orderBy: { createdAt: "desc" } }),
    prisma.product.findFirst({ where: { active: true } }),
    prisma.user.findFirst({ where: { role: "ADMIN" } }),
    prisma.supplier.findFirst({ where: { active: true } }),
    prisma.user.findUnique({ where: { username: DEMO.resident.identifier } }),
  ]);
  assert.ok(community, "seeded community required");
  assert.ok(otherCommunity, "a second seeded community is required");
  assert.ok(product, "seeded active product required");
  assert.ok(creator, "seeded admin user required");
  assert.ok(supplier, "seeded supplier required");
  assert.ok(residentUser, "seeded resident required");

  secondSupplier = await prisma.supplier.findFirst({
    where: { active: true, id: { not: supplier.id } },
  });
  if (!secondSupplier) {
    secondSupplier = await prisma.supplier.create({
      data: { name: code("Supplier"), active: true },
    });
    createdSupplierIds.push(secondSupplier.id);
  }

  let category = await prisma.category.findFirst();
  if (!category) {
    category = await prisma.category.create({ data: { name: code("Cat"), slug: code("cat") } });
    createdCategoryId = category.id;
  }
  extraProduct = await prisma.product.create({
    data: {
      name: "Archived campaign product",
      unit: "kg",
      price: 10,
      active: false,
      categoryId: category.id,
    },
  });
  createdProductIds.push(extraProduct.id);
});

after(async () => {
  if (createdCampaignIds.length > 0) {
    await prisma.order.deleteMany({ where: { campaignId: { in: createdCampaignIds } } });
    await prisma.campaign.deleteMany({ where: { id: { in: createdCampaignIds } } });
  }
  if (createdProductIds.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
  }
  if (createdCategoryId) {
    await prisma.category.deleteMany({ where: { id: createdCategoryId } });
  }
  if (createdSupplierIds.length > 0) {
    await prisma.supplier.deleteMany({ where: { id: { in: createdSupplierIds } } });
  }
  if (server) await server.close();
});

test("admin can publish a complete draft with a future deadline", async () => {
  const draft = await createCampaign({ status: "DRAFT" });
  const response = await patchCampaign(draft.id, { status: "OPEN" });

  assert.equal(response.status, 200);
  assert.equal(response.body.campaign.status, "OPEN");
});

test("publishing an expired draft is rejected until the deadline is extended", async () => {
  const draft = await createCampaign({ status: "DRAFT", deadline: past() });

  const rejected = await patchCampaign(draft.id, { status: "OPEN" });
  assert.equal(rejected.status, 422);
  assert.match(rejected.body.error.message, /future deadline/i);
  assert.equal((await prisma.campaign.findUnique({ where: { id: draft.id } })).status, "DRAFT");

  const extended = await patchCampaign(draft.id, { status: "OPEN", deadline: future().toISOString() });
  assert.equal(extended.status, 200);
  assert.equal(extended.body.campaign.status, "OPEN");
});

test("publishing is blocked when the product is archived", async () => {
  const draft = await createCampaign({ status: "DRAFT", productId: extraProduct.id });
  const response = await patchCampaign(draft.id, { status: "OPEN" });
  assert.equal(response.status, 422);
  assert.match(response.body.error.message, /archived/i);
});

test("creating a campaign validates product availability and community", async () => {
  const base = {
    title: "Invalid reference campaign",
    productId: "missing-product",
    communityId: community.id,
    targetQuantity: 5,
    unitPrice: 50,
    deadline: future().toISOString(),
  };

  const badProduct = await request(server.base, "/api/admin/campaigns", {
    method: "POST",
    token: adminToken,
    body: base,
  });
  assert.equal(badProduct.status, 422);
  assert.match(badProduct.body.error.message, /valid product/i);

  const badCommunity = await request(server.base, "/api/admin/campaigns", {
    method: "POST",
    token: adminToken,
    body: { ...base, productId: product.id, communityId: "missing-community" },
  });
  assert.equal(badCommunity.status, 422);
  assert.match(badCommunity.body.error.message, /valid community/i);

  if (extraProduct) {
    const archived = await request(server.base, "/api/admin/campaigns", {
      method: "POST",
      token: adminToken,
      body: { ...base, productId: extraProduct.id },
    });
    assert.equal(archived.status, 422);
    assert.match(archived.body.error.message, /archived/i);
  }
});

test("invalid status transitions are rejected by the API", async () => {
  const ordered = await createCampaign({ status: "ORDERED" });
  const draft = await createCampaign({ status: "DRAFT" });
  const open = await createCampaign({ status: "OPEN" });
  const closed = await createCampaign({ status: "CLOSED" });
  const cancelled = await createCampaign({ status: "CANCELLED" });

  const cases = [
    [ordered, "OPEN", /final|cannot be reopened/i],
    [ordered, "DRAFT", /final|cannot be reopened/i],
    [ordered, "CLOSED", /final|cannot be reopened/i],
    [draft, "ORDERED", /quotation/i],
    [open, "ORDERED", /quotation/i],
    [open, "QUORUM_REACHED", /automatically/i],
    [closed, "ORDERED", /quotation/i],
    [cancelled, "OPEN", /cancelled/i],
  ];

  for (const [campaign, status, pattern] of cases) {
    const response = await patchCampaign(campaign.id, { status });
    assert.equal(response.status, 400, `${campaign.status} -> ${status}`);
    assert.match(response.body.error.message, pattern, `${campaign.status} -> ${status}`);
    const stored = await prisma.campaign.findUnique({ where: { id: campaign.id } });
    assert.equal(stored.status, campaign.status, "rejected transition must not persist");
  }
});

test("quotation selection is rejected for a draft campaign", async () => {
  const draft = await createCampaign({ status: "DRAFT" });
  const quotation = await createQuotation(draft.id, supplier.id, 90);

  const response = await selectQuotation(quotation.id);
  assert.equal(response.status, 400);
  assert.match(response.body.error.message, /draft/i);

  const stored = await prisma.campaign.findUnique({ where: { id: draft.id } });
  assert.equal(stored.status, "DRAFT");
  assert.equal(await prisma.order.count({ where: { campaignId: draft.id } }), 0);

  const storedQuotation = await prisma.quotation.findUnique({ where: { id: quotation.id } });
  assert.equal(storedQuotation.status, "SUBMITTED");
});

test("a closed campaign with existing orders cannot be reopened", async () => {
  const closed = await createCampaign({ status: "CLOSED", deadline: future() });
  await createCampaignOrder(closed, residentUser, 2);

  const response = await patchCampaign(closed.id, {
    status: "OPEN",
    deadline: future().toISOString(),
  });
  assert.equal(response.status, 409);
  assert.match(response.body.error.message, /orders/i);

  const stored = await prisma.campaign.findUnique({ where: { id: closed.id } });
  assert.equal(stored.status, "CLOSED");
});

test("valid administrative transitions are accepted", async () => {
  const open = await createCampaign({ status: "OPEN" });
  const closed = await createCampaign({ status: "CLOSED", deadline: future() });
  const draft = await createCampaign({ status: "DRAFT" });

  const closedResponse = await patchCampaign(open.id, { status: "CLOSED" });
  assert.equal(closedResponse.status, 200);
  assert.equal(closedResponse.body.campaign.status, "CLOSED");

  const reopened = await patchCampaign(closed.id, { status: "OPEN" });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.campaign.status, "OPEN");

  const cancelled = await patchCampaign(draft.id, { status: "CANCELLED" });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.campaign.status, "CANCELLED");
});

test("a closed campaign past its deadline needs a new future deadline to reopen", async () => {
  const closed = await createCampaign({ status: "CLOSED", deadline: past() });

  const rejected = await patchCampaign(closed.id, { status: "OPEN" });
  assert.equal(rejected.status, 422);
  assert.match(rejected.body.error.message, /future deadline/i);

  const reopened = await patchCampaign(closed.id, {
    status: "OPEN",
    deadline: future().toISOString(),
  });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.campaign.status, "OPEN");
});

test("expired campaigns can be edited without resending or extending the deadline", async () => {
  const expired = await createCampaign({ status: "OPEN", deadline: past() });

  const titleOnly = await patchCampaign(expired.id, { title: "Renamed expired campaign" });
  assert.equal(titleOnly.status, 200);
  assert.equal(titleOnly.body.campaign.title, "Renamed expired campaign");

  const unchangedDeadline = await patchCampaign(expired.id, {
    title: "Renamed again",
    deadline: expired.deadline.toISOString(),
  });
  assert.equal(unchangedDeadline.status, 200);
  assert.equal(unchangedDeadline.body.campaign.title, "Renamed again");

  const newPastDeadline = await patchCampaign(expired.id, {
    deadline: new Date(expired.deadline.getTime() - 864e5).toISOString(),
  });
  assert.equal(newPastDeadline.status, 422);
  assert.match(newPastDeadline.body.error.message, /must be in the future/i);
});

test("product and community are immutable once residents have joined", async () => {
  const joined = await createCampaign({ status: "OPEN" });
  const resident = await prisma.user.findFirst({ where: { role: "RESIDENT" } });
  assert.ok(resident, "seeded resident required");
  await prisma.campaignParticipant.create({
    data: { campaignId: joined.id, userId: resident.id, quantity: 1 },
  });

  const productChange = await patchCampaign(joined.id, { productId: product.id });
  // Same product is a no-op and must stay allowed (editing other fields).
  assert.equal(productChange.status, 200);

  const otherProduct = await prisma.product.findFirst({
    where: { active: true, id: { not: product.id } },
  });
  if (otherProduct) {
    const changed = await patchCampaign(joined.id, { productId: otherProduct.id });
    assert.equal(changed.status, 400);
    assert.match(changed.body.error.message, /cannot change/i);
  }

  if (otherCommunity && otherCommunity.id !== community.id) {
    const changedCommunity = await patchCampaign(joined.id, { communityId: otherCommunity.id });
    assert.equal(changedCommunity.status, 400);
    assert.match(changedCommunity.body.error.message, /cannot change/i);
  }
});

test("two simultaneous quotation selections create only one set of bulk orders", async () => {
  const campaign = await createCampaign({ status: "OPEN", targetQuantity: 10 });
  const residents = await prisma.user.findMany({ where: { role: "RESIDENT" }, take: 2 });
  assert.equal(residents.length, 2, "two seeded residents required");

  await prisma.campaignParticipant.createMany({
    data: [
      { campaignId: campaign.id, userId: residents[0].id, quantity: 2 },
      { campaignId: campaign.id, userId: residents[1].id, quantity: 3 },
    ],
  });

  const firstQuote = await createQuotation(campaign.id, supplier.id, 90);
  const secondQuote = await createQuotation(campaign.id, secondSupplier.id, 85);

  const responses = await Promise.all([
    selectQuotation(firstQuote.id),
    selectQuotation(secondQuote.id),
  ]);
  const statuses = responses.map((response) => response.status).sort((a, b) => a - b);
  assert.deepEqual(statuses, [200, 400], "one selection must win and one must be rejected");

  const orders = await prisma.order.count({ where: { campaignId: campaign.id } });
  assert.equal(orders, 2, "one bulk order per participant, not one per selection");

  const deliveries = await prisma.delivery.count({
    where: { order: { is: { campaignId: campaign.id } } },
  });
  assert.equal(deliveries, orders, "each bulk order must keep its delivery row");

  const selected = await prisma.quotation.count({
    where: { campaignId: campaign.id, status: "SELECTED" },
  });
  assert.equal(selected, 1);

  const stored = await prisma.campaign.findUnique({ where: { id: campaign.id } });
  assert.equal(stored.status, "ORDERED");
});

test("quotation selection still sets ORDERED and creates one order per participant", async () => {
  const campaign = await createCampaign({ status: "OPEN" });
  const residents = await prisma.user.findMany({ where: { role: "RESIDENT" }, take: 2 });
  assert.equal(residents.length, 2, "two seeded residents required");

  await prisma.campaignParticipant.createMany({
    data: [
      { campaignId: campaign.id, userId: residents[0].id, quantity: 2 },
      { campaignId: campaign.id, userId: residents[1].id, quantity: 3 },
    ],
  });

  // Below-target selection is an existing, tested business rule. This test
  // deliberately keeps 5 pooled units against a target of 10.
  assert.ok(5 < campaign.targetQuantity, "successful selection should remain below target");

  const quoteResponse = await request(server.base, `/api/admin/campaigns/${campaign.id}/quotations`, {
    method: "POST",
    token: adminToken,
    body: {
      supplierId: supplier.id,
      unitPrice: 95.5,
      leadTimeDays: 2,
    },
  });
  assert.equal(quoteResponse.status, 201);

  const selection = await request(server.base, `/api/admin/quotations/${quoteResponse.body.quotation.id}/select`, {
    method: "POST",
    token: adminToken,
  });
  assert.equal(selection.status, 200);
  assert.equal(selection.body.ordersCreated, 2);

  const stored = await prisma.campaign.findUnique({
    where: { id: campaign.id },
    include: { quotations: true },
  });
  assert.equal(stored.status, "ORDERED");
  assert.equal(stored.unitPrice.toNumber(), 95.5);
  assert.equal(stored.quotations.find((quotation) => quotation.status === "SELECTED")?.id, quoteResponse.body.quotation.id);

  const orders = await prisma.order.count({ where: { campaignId: campaign.id } });
  assert.equal(orders, 2);
  const deliveries = await prisma.delivery.count({
    where: { order: { is: { campaignId: campaign.id } } },
  });
  assert.equal(deliveries, 2);

  const reselect = await patchCampaign(campaign.id, { status: "OPEN" });
  assert.equal(reselect.status, 400);
  assert.match(reselect.body.error.message, /final|cannot be reopened/i);
});

test("admin campaign routes reject unauthenticated and non-admin callers", async () => {
  const campaign = await createCampaign({ status: "DRAFT" });

  const anonymous = await request(server.base, `/api/admin/campaigns/${campaign.id}`, {
    method: "PATCH",
    body: { status: "OPEN" },
  });
  assert.equal(anonymous.status, 401);

  const resident = await patchCampaign(campaign.id, { status: "OPEN" }, residentToken);
  assert.equal(resident.status, 403);
});
