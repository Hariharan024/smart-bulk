import { app } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

/** Start the Express app on an ephemeral port. */
export async function startServer() {
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  const { port } = server.address();

  return {
    base: `http://127.0.0.1:${port}`,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await prisma.$disconnect();
    },
  };
}

/** Minimal JSON request helper (no supertest dependency). */
export async function request(base, path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  return { status: response.status, body: parsed };
}

export async function login(base, identifier, password) {
  const response = await request(base, "/api/auth/login", {
    method: "POST",
    body: { identifier, password },
  });
  if (response.status !== 200) {
    throw new Error(
      `Login failed for ${identifier}: ${response.status} ${JSON.stringify(response.body)}`
    );
  }
  return response.body.token;
}

export const DEMO = {
  resident: { identifier: "priya", password: "Resident@123" },
  secondResident: { identifier: "rahul", password: "Resident@123" },
  thirdResident: { identifier: "meena", password: "Resident@123" },
  admin: { identifier: "admin@communitybuy.in", password: "Admin@12345" },
};
