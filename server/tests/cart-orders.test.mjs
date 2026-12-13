import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";

let server;
let token;
let product;

before(async () => {
  server = await startServer();
  token = await login(server.base, DEMO.resident.identifier, DEMO.resident.password);

  // Start from a clean cart so assertions do not depend on seed carts.
  const cleared = await request(server.base, "/api/cart", { method: "DELETE", token });
  assert.equal(cleared.status, 200);

  const products = await request(server.base, "/api/products?pageSize=1");
  product = products.body.items[0];
});

after(async () => {
  await server.close();
});

test("cart add, quantity update and remove stay in sync", async () => {
  const added = await request(server.base, "/api/cart", {
    method: "POST",
    token,
    body: { productId: product.id, quantity: 2 },
  });
  assert.equal(added.status, 201);
  assert.equal(added.body.cart.count, 2);
  assert.equal(added.body.cart.items.length, 1);

  const item = added.body.cart.items[0];
  const expected = Number(product.price) * 2;
  assert.equal(added.body.cart.subtotal, Math.round(expected * 100) / 100);

  const patched = await request(server.base, `/api/cart/${item.id}`, {
    method: "PATCH",
    token,
    body: { quantity: 3 },
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.cart.count, 3);
  assert.equal(patched.body.cart.items[0].quantity, 3);

  const removed = await request(server.base, `/api/cart/${item.id}`, {
    method: "DELETE",
    token,
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.cart.count, 0);

  const empty = await request(server.base, "/api/cart", { method: "DELETE", token });
  assert.equal(empty.status, 200);
});

test("order lifecycle: place, pay, list, cancel", async () => {
  const added = await request(server.base, "/api/cart", {
    method: "POST",
    token,
    body: { productId: product.id, quantity: 3 },
  });
  assert.equal(added.status, 201);

  const placed = await request(server.base, "/api/orders", {
    method: "POST",
    token,
    body: { notes: "Automated test order" },
  });
  assert.equal(placed.status, 201);

  const order = placed.body.order;
  assert.match(order.code, /^ORD-/);
  assert.equal(order.status, "PENDING");
  assert.equal(order.paymentStatus, "UNPAID");
  assert.equal(order.notes, "Automated test order");
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].quantity, 3);
  assert.equal(order.totalAmount, Math.round(Number(product.price) * 3 * 100) / 100);

  // Checkout consumes the server cart.
  const cartAfter = await request(server.base, "/api/cart", { token });
  assert.equal(cartAfter.body.cart.count, 0);

  const paid = await request(server.base, `/api/orders/${order.id}/pay`, {
    method: "POST",
    token,
    body: { method: "SIMULATED_UPI" },
  });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.order.paymentStatus, "PAID");
  assert.equal(paid.body.order.status, "CONFIRMED");
  assert.match(paid.body.message, /payment/i);

  const payAgain = await request(server.base, `/api/orders/${order.id}/pay`, {
    method: "POST",
    token,
    body: { method: "SIMULATED_CARD" },
  });
  assert.equal(payAgain.status, 409);

  const list = await request(server.base, "/api/orders", { token });
  assert.equal(list.status, 200);
  assert.ok(list.body.orders.some((row) => row.id === order.id));

  const detail = await request(server.base, `/api/orders/${order.id}`, { token });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.order.id, order.id);
  assert.ok(detail.body.order.delivery);
  assert.ok(detail.body.order.payment);

  const cancelled = await request(server.base, `/api/orders/${order.id}/cancel`, {
    method: "POST",
    token,
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.order.status, "CANCELLED");
  assert.equal(cancelled.body.order.paymentStatus, "REFUNDED");

  const cancelAgain = await request(server.base, `/api/orders/${order.id}/cancel`, {
    method: "POST",
    token,
  });
  assert.equal(cancelAgain.status, 400);
});

test("cash on delivery confirms without marking the order paid", async () => {
  await request(server.base, "/api/cart", {
    method: "POST",
    token,
    body: { productId: product.id, quantity: 1 },
  });

  const placed = await request(server.base, "/api/orders", {
    method: "POST",
    token,
    body: {},
  });
  assert.equal(placed.status, 201);

  const cod = await request(server.base, `/api/orders/${placed.body.order.id}/pay`, {
    method: "POST",
    token,
    body: { method: "CASH_ON_DELIVERY" },
  });
  assert.equal(cod.status, 200);
  assert.equal(cod.body.order.status, "CONFIRMED");
  assert.equal(cod.body.order.paymentStatus, "UNPAID");
  assert.match(cod.body.message, /cash/i);

  // Leave the test database tidy for the next file.
  await request(server.base, `/api/orders/${placed.body.order.id}/cancel`, {
    method: "POST",
    token,
  });
});

test("checkout with an empty cart is rejected", async () => {
  await request(server.base, "/api/cart", { method: "DELETE", token });
  const response = await request(server.base, "/api/orders", {
    method: "POST",
    token,
    body: {},
  });
  assert.equal(response.status, 400);
  assert.match(response.body.error.message, /cart is empty/i);
});
