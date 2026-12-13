/**
 * Test environment. Import this before any application module so Prisma and the
 * config pick up the isolated test database.
 */
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { assertTestDatabase, deriveTestUrl } from "./test-db.mjs";

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: path.join(serverRoot, ".env") });

const baseUrl = process.env.DATABASE_URL;
if (!baseUrl) throw new Error("DATABASE_URL is missing; copy server/.env.example to server/.env.");

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || deriveTestUrl(baseUrl);
export const TEST_DATABASE_NAME = assertTestDatabase(TEST_DATABASE_URL);

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.NODE_ENV = "test";
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = "smart-bulk-test-secret";
