import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import "./helpers/env.mjs";
import { DEMO, login, request, startServer } from "./helpers/http.mjs";

let server;
let token;
let adminToken;
let firstId;
let secondId;

before(async () => {
  server = await startServer();
  token = await login(server.base, DEMO.thirdResident.identifier, DEMO.thirdResident.password);
  adminToken = await login(server.base, DEMO.admin.identifier, DEMO.admin.password);
});

after(async () => {
  if (firstId) {
    await request(server.base, `/api/addresses/${firstId}`, { method: "DELETE", token }).catch(
      () => {}
    );
  }
  await server.close();
});

test("address book create, default switch, edit and delete", async () => {
  const initial = await request(server.base, "/api/addresses", { token });
  assert.equal(initial.status, 200);
  const initialCount = initial.body.addresses.length;

  const created = await request(server.base, "/api/addresses", {
    method: "POST",
    token,
    body: {
      label: "Test Home",
      line1: "12 Test Street",
      line2: "Anna Nagar",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600001",
      phone: "9876500002",
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.addresses.length, initialCount + 1);

  const first = created.body.addresses.find((row) => row.label === "Test Home");
  assert.ok(first);
  firstId = first.id;
  assert.equal(first.isDefault, initialCount === 0);

  const second = await request(server.base, "/api/addresses", {
    method: "POST",
    token,
    body: {
      label: "Test Work",
      line1: "99 Office Road",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600113",
      phone: "9876500002",
    },
  });
  assert.equal(second.status, 201);

  const work = second.body.addresses.find((row) => row.label === "Test Work");
  assert.ok(work);
  secondId = work.id;
  assert.equal(work.isDefault, false);

  const switched = await request(server.base, `/api/addresses/${secondId}/default`, {
    method: "POST",
    token,
  });
  assert.equal(switched.status, 200);
  assert.equal(switched.body.addresses.find((row) => row.id === secondId).isDefault, true);
  assert.equal(switched.body.addresses.find((row) => row.id === firstId).isDefault, false);

  const edited = await request(server.base, `/api/addresses/${firstId}`, {
    method: "PATCH",
    token,
    body: { line1: "99 Updated Street" },
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.addresses.find((row) => row.id === firstId).line1, "99 Updated Street");

  const deleted = await request(server.base, `/api/addresses/${secondId}`, {
    method: "DELETE",
    token,
  });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.addresses.some((row) => row.id === secondId), false);
  assert.equal(deleted.body.addresses.find((row) => row.id === firstId).isDefault, true);
});

test("invalid address payloads are rejected", async () => {
  const response = await request(server.base, "/api/addresses", {
    method: "POST",
    token,
    body: { label: "Broken", line1: "x", pincode: "12" },
  });
  assert.equal(response.status, 422);
  assert.ok(response.body.error.details.length >= 2);
});

test("services directory is public and seeded", async () => {
  const response = await request(server.base, "/api/services");
  assert.equal(response.status, 200);
  assert.ok(response.body.services.length >= 6);
  assert.ok(response.body.services.every((service) => service.active === true));

  const filtered = await request(server.base, "/api/services?category=Cleaning");
  assert.equal(filtered.status, 200);
  assert.ok(filtered.body.services.every((service) => service.category === "Cleaning"));
});

test("resident enquiry is created, listed and admin-managed", async () => {
  const services = await request(server.base, "/api/services");
  const service = services.body.services[0];

  const created = await request(server.base, `/api/services/${service.id}/enquiries`, {
    method: "POST",
    token,
    body: {
      contactPhone: "9876500002",
      addressText: "12 Test Street, Chennai",
      notes: "Automated test enquiry",
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.enquiry.status, "NEW");
  assert.equal(created.body.enquiry.service.id, service.id);

  const mine = await request(server.base, "/api/services/enquiries/mine", { token });
  assert.equal(mine.status, 200);
  assert.ok(mine.body.enquiries.some((row) => row.id === created.body.enquiry.id));

  const forbidden = await request(
    server.base,
    `/api/services/enquiries/${created.body.enquiry.id}`,
    { method: "PATCH", token, body: { status: "CONTACTED" } }
  );
  assert.equal(forbidden.status, 403);

  const adminUpdate = await request(
    server.base,
    `/api/services/enquiries/${created.body.enquiry.id}`,
    { method: "PATCH", token: adminToken, body: { status: "CONTACTED" } }
  );
  assert.equal(adminUpdate.status, 200);
  assert.equal(adminUpdate.body.enquiry.status, "CONTACTED");
});
