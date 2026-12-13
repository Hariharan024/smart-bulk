import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";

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
