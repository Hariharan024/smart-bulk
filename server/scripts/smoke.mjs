/**
 * End-to-end smoke test against a running API.
 *   node scripts/smoke.mjs
 * Uses a unique resident/campaign each run so it is safe to repeat.
 */
const BASE = process.env.API_URL || "http://localhost:4000/api";

let passed = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`  FAIL  ${name}${detail ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}

async function api(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

const stamp = Date.now();
const smokeUsername = `smoke_${String(stamp).slice(-8)}`;
const smokePhone = `97${String(stamp).slice(-6)}01`;
const smokePhoneAlt = `97${String(stamp).slice(-6)}02`;

async function main() {
  console.log("\nHealth");
  const health = await api("/health");
  check("health returns ok", health.status === 200 && health.data.status === "ok", health);

  console.log("\nAuthentication and roles");
  const anonymousAdmin = await api("/admin/analytics");
  check("anonymous admin call is rejected", anonymousAdmin.status === 401, anonymousAdmin.status);

  const badLogin = await api("/auth/login", {
    method: "POST",
    body: { email: "priya@example.com", password: "wrong-password" },
  });
  check("wrong password is rejected", badLogin.status === 401, badLogin.status);

  const adminLogin = await api("/auth/login", {
    method: "POST",
    body: { email: "admin@communitybuy.in", password: "Admin@12345" },
  });
  check("admin can sign in", adminLogin.status === 200 && adminLogin.data.user.role === "ADMIN", adminLogin.status);
  const adminToken = adminLogin.data?.token;

  const pinLookup = await api("/communities/lookup?pinCode=600001");
  check(
    "PIN lookup resolves a community",
    pinLookup.status === 200 && pinLookup.data.community.pinCode === "600001",
    pinLookup
  );

  const badPin = await api("/communities/lookup?pinCode=999999");
  check("unknown PIN is rejected", badPin.status === 404, badPin.status);

  const email = `smoke.${stamp}@example.com`;
  const register = await api("/auth/register", {
    method: "POST",
    body: {
      name: "Smoke Tester",
      username: smokeUsername,
      email,
      password: "Resident@123",
      confirmPassword: "Resident@123",
      phone: smokePhone,
      pinCode: "600001",
      address: "Flat 9A, Green Meadows, Anna Nagar, Chennai",
    },
  });
  check(
    "resident registration joins the PIN community",
    register.status === 201 && register.data.user.community.pinCode === "600001",
    register
  );
  const residentToken = register.data?.token;
  const residentId = register.data?.user?.id;

  const forbidden = await api("/admin/analytics", { token: residentToken });
  check("resident cannot read admin analytics", forbidden.status === 403, forbidden.status);

  const duplicate = await api("/auth/register", {
    method: "POST",
    body: {
      name: "Smoke Tester",
      username: `${smokeUsername}_x`,
      email,
      password: "Resident@123",
      confirmPassword: "Resident@123",
      phone: smokePhoneAlt,
      pinCode: "600001",
      address: "Flat 9A, Green Meadows, Anna Nagar, Chennai",
    },
  });
  check("duplicate email is rejected", duplicate.status === 409, duplicate.status);

  console.log("\nCatalog, cart and individual order");
  const categories = await api("/categories");
  check("catalog lists categories", categories.status === 200 && categories.data.categories.length >= 5, categories.status);

  const products = await api("/products?search=Tomatoes");
  check("catalog search returns a product", products.status === 200 && products.data.items.length >= 1, products.status);
  const tomato = products.data.items[0];

  const addCart = await api("/cart", {
    method: "POST",
    token: residentToken,
    body: { productId: tomato.id, quantity: 3 },
  });
  check(
    "adding to cart updates quantity",
    addCart.status === 201 && addCart.data.cart.items[0].quantity === 3,
    addCart
  );

  const patchCart = await api(`/cart/${addCart.data.cart.items[0].id}`, {
    method: "PATCH",
    token: residentToken,
    body: { quantity: 4 },
  });
  check("cart quantity can be changed", patchCart.status === 200 && patchCart.data.cart.items[0].quantity === 4, patchCart);

  const checkout = await api("/orders", {
    method: "POST",
    token: residentToken,
    body: { notes: "Leave at the door" },
  });
  check("checkout creates an order", checkout.status === 201 && Array.isArray(checkout.data.order.items), checkout);
  check("cart is cleared after checkout", checkout.data?.order?.items?.length === 1, checkout.data?.order?.items);
  const individualOrder = checkout.data?.order;

  const emptyCheckout = await api("/orders", { method: "POST", token: residentToken, body: {} });
  check("empty cart cannot be checked out", emptyCheckout.status === 400, emptyCheckout.status);

  const payIndividual = await api(`/orders/${individualOrder.id}/pay`, {
    method: "POST",
    token: residentToken,
    body: { method: "SIMULATED_UPI" },
  });
  check(
    "simulated payment marks the order paid",
    payIndividual.status === 200 && payIndividual.data.order.paymentStatus === "PAID",
    payIndividual
  );
  check("payment creates a receipt", Boolean(payIndividual.data?.order?.payment?.reference), payIndividual.data?.order?.payment);

  const myOrders = await api("/orders", { token: residentToken });
  check("resident sees order history", myOrders.status === 200 && myOrders.data.orders.length === 1, myOrders.status);

  const accessibleByAdmin = await api(`/orders/${individualOrder.id}`, { token: adminToken });
  check("admin can read a resident order", accessibleByAdmin.status === 200, accessibleByAdmin.status);

  console.log("\nBulk campaign, aggregation and quotation selection");
  const communities = await api("/admin/communities", { token: adminToken });
  const green = communities.data.communities.find((entry) => entry.pinCode === "600001");

  const catalogRice = await api("/products?search=Sona");
  const rice = catalogRice.data.items[0];

  const createdCampaign = await api("/admin/campaigns", {
    method: "POST",
    token: adminToken,
    body: {
      title: `Smoke Rice Pool ${stamp}`,
      description: "Temporary campaign created by the smoke test.",
      productId: rice.id,
      communityId: green.id,
      targetQuantity: 5,
      unitPrice: 1100,
      deadline: new Date(Date.now() + 7 * 864e5).toISOString(),
      status: "OPEN",
    },
  });
  check("admin creates a campaign", createdCampaign.status === 201, createdCampaign);
  const campaign = createdCampaign.data?.campaign;

  const otherCommunity = await api("/campaigns/" + campaign.id, { token: adminToken });
  check("admin can read the campaign", otherCommunity.status === 200, otherCommunity.status);

  const join = await api(`/campaigns/${campaign.id}/join`, {
    method: "POST",
    token: residentToken,
    body: { quantity: 6 },
  });
  check("resident joins with quantity", join.status === 200 && join.data.campaign.joinedQuantity === 6, join);
  check(
    "quorum is detected automatically",
    join.data?.campaign?.status === "QUORUM_REACHED" && join.data?.campaign?.progress === 1,
    join.data?.campaign
  );

  const demand = await api(`/campaigns/${campaign.id}/demand`, { token: residentToken });
  check(
    "demand endpoint aggregates quantity",
    demand.status === 200 && demand.data.demand.totalQuantity === 6,
    demand
  );

  const updateJoin = await api(`/campaigns/${campaign.id}/join`, {
    method: "POST",
    token: residentToken,
    body: { quantity: 2 },
  });
  check(
    "joining again updates rather than duplicates",
    updateJoin.status === 200 &&
      updateJoin.data.campaign.totalQuantity === 2 &&
      updateJoin.data.campaign.status === "OPEN",
    updateJoin.data?.campaign
  );

  await api(`/campaigns/${campaign.id}/join`, {
    method: "POST",
    token: residentToken,
    body: { quantity: 6 },
  });

  const suppliers = await api("/admin/suppliers", { token: adminToken });
  const [supplierA, supplierB] = suppliers.data.suppliers;

  const quoteA = await api(`/admin/campaigns/${campaign.id}/quotations`, {
    method: "POST",
    token: adminToken,
    body: { supplierId: supplierA.id, unitPrice: 1090, leadTimeDays: 4, notes: "Smoke quote A" },
  });
  const quoteB = await api(`/admin/campaigns/${campaign.id}/quotations`, {
    method: "POST",
    token: adminToken,
    body: { supplierId: supplierB.id, unitPrice: 1065, leadTimeDays: 2, notes: "Smoke quote B" },
  });
  check("supplier quotations can be submitted", quoteA.status === 201 && quoteB.status === 201, {
    quoteA: quoteA.status,
    quoteB: quoteB.status,
  });

  const comparison = await api(`/admin/campaigns/${campaign.id}/quotations`, { token: adminToken });
  const cheapest = comparison.data.quotations[0];
  check(
    "quotations are ordered by price",
    comparison.status === 200 &&
      comparison.data.quotations.length === 2 &&
      comparison.data.quotations[0].unitPrice <= comparison.data.quotations[1].unitPrice,
    comparison.data?.quotations?.map((q) => q.unitPrice)
  );

  const select = await api(`/admin/quotations/${cheapest.id}/select`, { method: "POST", token: adminToken });
  check(
    "selecting a quotation creates bulk orders",
    select.status === 200 && select.data.ordersCreated === 1,
    select
  );

  const residentOrders = await api("/orders", { token: residentToken });
  const bulkOrder = residentOrders.data.orders.find((order) => order.type === "BULK");
  check(
    "resident receives the generated bulk order at the winning price",
    Boolean(bulkOrder) && bulkOrder.totalAmount === 6 * cheapest.unitPrice,
    bulkOrder
  );

  const lockedCampaign = await api(`/admin/campaigns/${campaign.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { unitPrice: 1 },
  });
  check("ordered campaign price is locked", lockedCampaign.status === 400, lockedCampaign.status);

  console.log("\nDelivery lifecycle");
  const payBulk = await api(`/orders/${bulkOrder.id}/pay`, {
    method: "POST",
    token: residentToken,
    body: { method: "SIMULATED_CARD" },
  });
  check("bulk order can be paid", payBulk.status === 200 && payBulk.data.order.paymentStatus === "PAID", payBulk);

  const deliveries = await api("/admin/deliveries", { token: adminToken });
  const delivery = deliveries.data.deliveries.find((entry) => entry.order.id === bulkOrder.id);
  check("delivery record exists for the order", Boolean(delivery), deliveries.status);

  const dispatch = await api(`/admin/deliveries/${delivery.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "OUT_FOR_DELIVERY", agentName: "Smoke Agent" },
  });
  check("delivery moves out for delivery", dispatch.status === 200 && dispatch.data.delivery.status === "OUT_FOR_DELIVERY", dispatch);

  const delivered = await api(`/admin/deliveries/${delivery.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "DELIVERED", trackingNote: "Delivered by smoke test" },
  });
  check("delivery completes", delivered.status === 200 && delivered.data.delivery.status === "DELIVERED", delivered);

  const syncedOrder = await api(`/orders/${bulkOrder.id}`, { token: residentToken });
  check(
    "order status follows the delivery",
    syncedOrder.data.order.status === "DELIVERED" && Boolean(syncedOrder.data.order.delivery.deliveredAt),
    syncedOrder.data?.order?.status
  );

  console.log("\nAdmin analytics reflects activity");
  const analytics = await api("/admin/analytics", { token: adminToken });
  check("analytics returns KPIs", analytics.status === 200 && analytics.data.kpis.residents >= 6, analytics.status);
  check("revenue trend has six months", analytics.data?.revenueTrend?.length === 6, analytics.data?.revenueTrend?.length);

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log("\nFailures:");
    for (const failure of failures) {
      console.log(`- ${failure.name}: ${JSON.stringify(failure.detail)}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Smoke test crashed:", error);
  process.exitCode = 1;
});
