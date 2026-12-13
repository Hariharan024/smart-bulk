/**
 * Prepares the isolated test database:
 *   1. creates "<database>_test" when missing,
 *   2. applies Prisma migrations,
 *   3. reseeds demo data.
 *
 * Run with `npm test` (server/). The demo database is never touched.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

import {
  assertTestDatabase,
  databaseName,
  deriveTestUrl,
  maintenanceUrl,
} from "../tests/helpers/test-db.mjs";

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv.config({ path: path.join(serverRoot, ".env") });

const baseUrl = process.env.DATABASE_URL;
if (!baseUrl) {
  throw new Error("DATABASE_URL is missing; copy server/.env.example to server/.env.");
}

const testUrl = process.env.TEST_DATABASE_URL || deriveTestUrl(baseUrl);
const testName = assertTestDatabase(testUrl);

if (testUrl === baseUrl) {
  throw new Error("TEST_DATABASE_URL must differ from DATABASE_URL.");
}

function run(label, script, args, env) {
  console.log(`[test-db] ${label}`);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: serverRoot,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${label} failed with exit code ${result.status}`);
  }
}

async function ensureDatabase() {
  const admin = new PrismaClient({ datasourceUrl: maintenanceUrl(testUrl) });
  try {
    const rows = await admin.$queryRawUnsafe(
      "SELECT pg_encoding_to_char(encoding) AS encoding FROM pg_database WHERE datname = $1",
      testName
    );
    const existing = rows[0];

    if (existing && existing.encoding !== "UTF8") {
      // The Windows embedded cluster defaults to WIN1252, but the schema and
      // seed contain emoji, so the test database must be UTF8.
      console.log(`[test-db] recreating ${testName} as UTF8 (was ${existing.encoding})`);
      await admin.$queryRawUnsafe(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${testName}' AND pid <> pg_backend_pid()`
      );
      await admin.$executeRawUnsafe(`DROP DATABASE "${testName}"`);
    } else if (existing) {
      console.log(`[test-db] database ${testName} already exists`);
      return;
    }

    await admin.$executeRawUnsafe(
      `CREATE DATABASE "${testName}" WITH ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`
    );
    console.log(`[test-db] created database ${testName} (UTF8)`);
  } catch (error) {
    const code = error?.meta?.code || error?.code;
    const message = String(error?.message || "");
    if (code !== "42P04" && !message.includes("already exists")) throw error;
    console.log(`[test-db] database ${testName} already exists`);
  } finally {
    await admin.$disconnect();
  }
}

await ensureDatabase();

const env = {
  ...process.env,
  DATABASE_URL: testUrl,
  NODE_ENV: "test",
  JWT_SECRET: process.env.JWT_SECRET || "smart-bulk-test-secret",
};

run("applying migrations", path.join(serverRoot, "node_modules", "prisma", "build", "index.js"), [
  "migrate",
  "deploy",
], env);

run("seeding demo data", path.join(serverRoot, "prisma", "seed.js"), [], env);

console.log(`[test-db] ready: ${databaseName(testUrl)}`);
