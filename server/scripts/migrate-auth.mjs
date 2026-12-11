/**
 * Safe, additive migration for the auth upgrade.
 *
 * - Removes the two approved `Smoke Tester` artifacts (and only their data).
 * - Adds `User.username` and `User.pinCode` without recreating any table.
 * - Backfills existing users from their email + community PIN.
 * - Enforces unique username and phone indexes.
 *
 * Usage:  node scripts/migrate-auth.mjs
 */
import { Client } from "pg";

const connection = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/smartbulk";

const client = new Client({ connectionString: connection });

function usernameBase(email) {
  const local = String(email).split("@")[0].toLowerCase();
  const clean = local.replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  if (clean.length >= 3) return clean.slice(0, 30);
  const padded = `user_${clean}`.replace(/_+/g, "_");
  return padded.slice(0, 30);
}

async function main() {
  await client.connect();
  await client.query("BEGIN");

  // 1. Remove the explicitly approved smoke-test accounts and their artifacts.
  const smoke = await client.query(
    `SELECT id FROM "User" WHERE name = 'Smoke Tester' AND email LIKE 'smoke.%@example.com'`
  );
  const smokeIds = smoke.rows.map((row) => row.id);
  if (smokeIds.length) {
    await client.query(`DELETE FROM "Payment" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`, [smokeIds]);
    await client.query(`DELETE FROM "Delivery" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`, [smokeIds]);
    await client.query(`DELETE FROM "OrderItem" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`, [smokeIds]);
    await client.query(`DELETE FROM "Order" WHERE "userId" = ANY($1)`, [smokeIds]);
    await client.query(`DELETE FROM "CampaignParticipant" WHERE "userId" = ANY($1)`, [smokeIds]);
    await client.query(`DELETE FROM "CartItem" WHERE "userId" = ANY($1)`, [smokeIds]);
    await client.query(`DELETE FROM "User" WHERE id = ANY($1)`, [smokeIds]);
    console.log(`[migrate] removed ${smokeIds.length} approved smoke-test account(s)`);
  }

  // 2. Add nullable columns. No table is dropped or recreated.
  await client.query(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "username" TEXT`);
  await client.query(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "pinCode" TEXT`);

  // 3. Backfill existing users.
  const { rows } = await client.query(`
    SELECT u.id, u.email, u.username, u."pinCode", c."pinCode" AS community_pin
    FROM "User" u
    LEFT JOIN "Community" c ON c.id = u."communityId"
  `);

  const used = new Set(rows.map((row) => row.username).filter(Boolean));
  for (const row of rows) {
    let username = row.username;
    if (!username) {
      const base = usernameBase(row.email);
      username = base;
      let suffix = 1;
      while (used.has(username)) {
        suffix += 1;
        username = `${base.slice(0, 27)}_${suffix}`;
      }
    }
    used.add(username);
    const pinCode = row.pinCode || row.community_pin || null;
    if (username !== row.username || pinCode !== row.pinCode) {
      await client.query(`UPDATE "User" SET "username" = $1, "pinCode" = $2 WHERE id = $3`, [
        username,
        pinCode,
        row.id,
      ]);
    }
  }
  console.log(`[migrate] backfilled ${rows.length} user(s)`);

  // 4. Enforce uniqueness and required username.
  await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`);
  await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS "User_phone_key" ON "User"("phone")`);
  await client.query(`ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL`);

  await client.query("COMMIT");

  const summary = await client.query(`
    SELECT u."username", u.email, u."pinCode", c.name AS community
    FROM "User" u LEFT JOIN "Community" c ON c.id = u."communityId"
    ORDER BY u."createdAt"
  `);
  console.log("[migrate] users after migration:");
  for (const user of summary.rows) {
    console.log(`  ${user.username.padEnd(14)} ${user.email.padEnd(28)} PIN ${user.pinCode || "—"}  ${user.community || "—"}`);
  }
  console.log("[migrate] done");
}

main()
  .catch(async (error) => {
    try {
      await client.query("ROLLBACK");
    } catch {}
    console.error("[migrate] failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end().catch(() => {});
  });
