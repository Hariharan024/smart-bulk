import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";
import { prisma } from "../src/lib/prisma.js";

let server;

before(async () => {
  server = await startServer();
});

after(async () => {
  await server.close();
});

const stamp = Date.now();
const newUser = {
  name: "Automated Tester",
  username: `test_${stamp}`,
  email: `test_${stamp}@example.com`,
  password: "Resident@123",
  confirmPassword: "Resident@123",
  phone: `9${String(stamp).slice(-9)}`,
  pinCode: "600001",
  address: "12 Test Street, Chennai",
};

test("health endpoint reports ok", async () => {
  const response = await request(server.base, "/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
  assert.equal(response.body.service, "smart-bulk-api");
});

test("login rejects a wrong password", async () => {
  const response = await request(server.base, "/api/auth/login", {
    method: "POST",
    body: { identifier: DEMO.resident.identifier, password: "wrong-password" },
  });
  assert.equal(response.status, 401);
  assert.match(response.body.error.message, /incorrect/i);
});

test("login returns a token and public user", async () => {
  const response = await request(server.base, "/api/auth/login", {
    method: "POST",
    body: DEMO.resident,
  });

  assert.equal(response.status, 200);
  assert.ok(response.body.token);
  assert.equal(response.body.user.username, "priya");
  assert.equal(response.body.user.community.pinCode, "600001");
  assert.equal(response.body.user.passwordHash, undefined);
});

test("me requires a token and returns the signed-in resident", async () => {
  const anonymous = await request(server.base, "/api/auth/me");
  assert.equal(anonymous.status, 401);

  const token = await login(server.base, DEMO.resident.identifier, DEMO.resident.password);
  const response = await request(server.base, "/api/auth/me", { token });
  assert.equal(response.status, 200);
  assert.equal(response.body.user.username, "priya");
});

test("register creates a resident, rejects duplicates and bad payloads", async () => {
  const created = await request(server.base, "/api/auth/register", {
    method: "POST",
    body: newUser,
  });
  assert.equal(created.status, 201);
  assert.ok(created.body.token);
  assert.equal(created.body.user.username, newUser.username);
  assert.equal(created.body.user.community.pinCode, "600001");
  assert.equal(created.body.user.passwordHash, undefined);

  const duplicate = await request(server.base, "/api/auth/register", {
    method: "POST",
    body: {
      ...newUser,
      email: `other_${stamp}@example.com`,
      phone: `8${String(stamp).slice(-9)}`,
    },
  });
  assert.equal(duplicate.status, 409);
  assert.match(duplicate.body.error.message, /username/i);

  const mismatch = await request(server.base, "/api/auth/register", {
    method: "POST",
    body: {
      ...newUser,
      username: `mismatch_${stamp}`,
      email: `mismatch_${stamp}@example.com`,
      phone: `7${String(stamp).slice(-9)}`,
      confirmPassword: "Different@123",
    },
  });
  assert.equal(mismatch.status, 422);
  assert.equal(mismatch.body.error.details[0].path, "confirmPassword");
});

function profileTestUser(label = "profile") {
  const unique = `${label}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    name: "Profile Test Resident",
    username: unique.toLowerCase().slice(0, 30),
    email: `${unique}@example.com`,
    password: "Resident@123",
    confirmPassword: "Resident@123",
    phone: `9${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`,
    pinCode: "600001",
    address: "12 Test Street, Chennai",
  };
}

async function registerProfileUser(input) {
  const response = await request(server.base, "/api/auth/register", {
    method: "POST",
    body: input,
  });
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return response.body;
}

async function removeProfileUser(userId) {
  await prisma.user.deleteMany({ where: { id: userId } });
}

test("a resident can update supported profile fields without exposing private data", async () => {
  const input = profileTestUser();
  const registered = await registerProfileUser(input);
  const token = registered.token;

  try {
    const updated = await request(server.base, "/api/auth/me", {
      method: "PATCH",
      token,
      body: {
        name: "  Updated Resident  ",
        phone: "98765 43210",
        address: " 42 Updated Street, Chennai ",
      },
    });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.user.name, "Updated Resident");
    assert.equal(updated.body.user.phone, "98765 43210");
    assert.equal(updated.body.user.address, "42 Updated Street, Chennai");
    assert.equal(updated.body.user.email, input.email);
    assert.equal(updated.body.user.username, input.username);
    assert.equal(updated.body.user.passwordHash, undefined);

    const me = await request(server.base, "/api/auth/me", { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.name, "Updated Resident");
    assert.equal(me.body.user.phone, "98765 43210");
  } finally {
    await removeProfileUser(registered.user.id);
  }
});

test("profile updates reject values outside the backend rules", async () => {
  const input = profileTestUser("profilevalidation");
  const registered = await registerProfileUser(input);
  const token = registered.token;

  try {
    const cases = [
      { body: { name: "A" }, path: "name" },
      { body: { name: "x".repeat(81) }, path: "name" },
      { body: { phone: "call me" }, path: "phone" },
      { body: { phone: "123" }, path: "phone" },
      { body: { address: "x".repeat(241) }, path: "address" },
    ];

    for (const { body, path } of cases) {
      const response = await request(server.base, "/api/auth/me", {
        method: "PATCH",
        token,
        body,
      });
      assert.equal(response.status, 422, `${path}: ${JSON.stringify(body)}`);
      assert.equal(response.body.error.details[0].path, path);
    }

    const stored = await prisma.user.findUnique({ where: { id: registered.user.id } });
    assert.equal(stored.name, input.name);
    assert.equal(stored.phone, input.phone);
    assert.equal(stored.address, input.address);
  } finally {
    await removeProfileUser(registered.user.id);
  }
});

test("changing community keeps the session, cart and existing records", async () => {
  const input = profileTestUser("community");
  const registered = await registerProfileUser(input);
  const token = registered.token;
  const userId = registered.user.id;

  try {
    const target = await prisma.community.findUnique({ where: { pinCode: "600042" } });
    assert.ok(target, "seeded 600042 community required");

    const product = await prisma.product.findFirst({ where: { active: true } });
    assert.ok(product, "seeded active product required");

    const cart = await request(server.base, "/api/cart", {
      method: "POST",
      token,
      body: { productId: product.id, quantity: 2 },
    });
    assert.equal(cart.status, 201);
    assert.equal(cart.body.cart.items.length, 1);
    assert.equal(cart.body.cart.items[0].quantity, 2);

    const changed = await request(server.base, "/api/auth/me/community", {
      method: "PATCH",
      token,
      body: { pinCode: target.pinCode },
    });

    assert.equal(changed.status, 200);
    assert.equal(changed.body.user.pinCode, target.pinCode);
    assert.equal(changed.body.user.community.pinCode, target.pinCode);
    assert.equal(changed.body.user.passwordHash, undefined);

    // The JWT is keyed to the user id, so the same session remains valid.
    const me = await request(server.base, "/api/auth/me", { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.community.pinCode, target.pinCode);

    // Community changes do not delete cart items or other resident records.
    const storedCart = await request(server.base, "/api/cart", { token });
    assert.equal(storedCart.status, 200);
    assert.equal(storedCart.body.cart.items.length, 1);
    assert.equal(storedCart.body.cart.items[0].productId, product.id);
    assert.equal(storedCart.body.cart.items[0].quantity, 2);

    const missingPin = "699999";
    const missing = await prisma.community.findUnique({ where: { pinCode: missingPin } });
    assert.equal(missing, null, "test PIN must not exist");
    const rejected = await request(server.base, "/api/auth/me/community", {
      method: "PATCH",
      token,
      body: { pinCode: missingPin },
    });
    assert.equal(rejected.status, 400);
    assert.match(rejected.body.error.message, /No community/i);

    const invalid = await request(server.base, "/api/auth/me/community", {
      method: "PATCH",
      token,
      body: { pinCode: "12ab" },
    });
    assert.equal(invalid.status, 422);

    const unchanged = await prisma.user.findUnique({ where: { id: userId } });
    assert.equal(unchanged.pinCode, target.pinCode);
  } finally {
    await removeProfileUser(userId);
  }
});
