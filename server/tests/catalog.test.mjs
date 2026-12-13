import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { request, startServer } from "./helpers/http.mjs";

let server;

before(async () => {
  server = await startServer();
});

after(async () => {
  await server.close();
});

test("categories include their active product counts", async () => {
  const response = await request(server.base, "/api/categories");
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.categories));
  assert.ok(response.body.categories.length >= 6);
  for (const category of response.body.categories) {
    assert.equal(typeof category._count.products, "number");
  }
});

test("catalogue paginates the seeded 32 products", async () => {
  const response = await request(server.base, "/api/products?pageSize=60");
  assert.equal(response.status, 200);
  assert.ok(response.body.total >= 32);
  assert.equal(response.body.page, 1);
  assert.equal(response.body.pageSize, 60);
  assert.equal(response.body.hasMore, false);
  assert.ok(response.body.items.every((product) => product.active === true));
});

test("price sorting is ascending and respects maxPrice", async () => {
  const sorted = await request(server.base, "/api/products?sort=price_asc&pageSize=60");
  assert.equal(sorted.status, 200);
  const prices = sorted.body.items.map((product) => Number(product.price));
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));

  const cheap = await request(server.base, "/api/products?maxPrice=50&pageSize=60");
  assert.equal(cheap.status, 200);
  assert.ok(cheap.body.total > 0);
  assert.ok(cheap.body.items.every((product) => Number(product.price) <= 50));
});

test("search, category and brand filters narrow the catalogue", async () => {
  const milk = await request(server.base, "/api/products?search=milk&pageSize=60");
  assert.equal(milk.status, 200);
  assert.equal(milk.body.total, 1);
  assert.equal(milk.body.items[0].name, "Milk");

  const staples = await request(server.base, "/api/products?category=staples&pageSize=60");
  assert.equal(staples.status, 200);
  assert.ok(staples.body.total > 0);
  assert.ok(staples.body.items.every((product) => product.category.slug === "staples"));

  const amul = await request(server.base, "/api/products?brand=amul&pageSize=60");
  assert.equal(amul.status, 200);
  assert.ok(amul.body.total > 0);
  assert.ok(amul.body.items.every((product) => /amul/i.test(product.brand)));
});

test("product detail returns one product and 404s for a missing id", async () => {
  const list = await request(server.base, "/api/products?pageSize=1");
  const [first] = list.body.items;

  const detail = await request(server.base, `/api/products/${first.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.product.id, first.id);
  assert.ok(detail.body.product.imageUrl);

  const missing = await request(server.base, "/api/products/does-not-exist");
  assert.equal(missing.status, 404);
});

test("invalid catalogue query values are rejected", async () => {
  const response = await request(server.base, "/api/products?sort=cheapest");
  assert.equal(response.status, 422);
  assert.match(response.body.error.message, /fields need attention/i);
});
