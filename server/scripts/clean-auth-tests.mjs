/**
 * Removes only the test residents created by scripts/auth-smoke.mjs and
 * scripts/smoke.mjs, plus the temporary campaigns/communities they produced.
 * Seed users are never matched.
 *
 * Usage: node scripts/clean-auth-tests.mjs
 */
import { Client } from "pg";

const client = new Client({
  connectionString:
    process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/smartbulk",
});

async function main() {
  await client.connect();
  await client.query("BEGIN");

  const { rows } = await client.query(`
    SELECT id, email FROM "User"
    WHERE email LIKE 'auth.%@example.com'
       OR email LIKE 'smoke.%@example.com'
       OR email LIKE 'ravi.%@example.com'
  `);
  const ids = rows.map((row) => row.id);

  if (ids.length) {
    await client.query(
      `DELETE FROM "Payment" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`,
      [ids]
    );
    await client.query(
      `DELETE FROM "Delivery" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`,
      [ids]
    );
    await client.query(
      `DELETE FROM "OrderItem" WHERE "orderId" IN (SELECT id FROM "Order" WHERE "userId" = ANY($1))`,
      [ids]
    );
    await client.query(`DELETE FROM "Order" WHERE "userId" = ANY($1)`, [ids]);
    await client.query(`DELETE FROM "CampaignParticipant" WHERE "userId" = ANY($1)`, [ids]);
    await client.query(`DELETE FROM "CartItem" WHERE "userId" = ANY($1)`, [ids]);
    await client.query(`DELETE FROM "User" WHERE id = ANY($1)`, [ids]);
  }

  const campaigns = await client.query(`DELETE FROM "Campaign" WHERE title LIKE 'Smoke Rice Pool %'`);

  const communities = await client.query(`
    DELETE FROM "Community" c
    WHERE c.name LIKE 'Community %'
      AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u."communityId" = c.id)
      AND NOT EXISTS (SELECT 1 FROM "Campaign" cp WHERE cp."communityId" = c.id)
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE o."communityId" = c.id)
  `);

  await client.query("COMMIT");
  console.log(`[cleanup] removed ${ids.length} test resident(s)`);
  console.log(`[cleanup] removed ${campaigns.rowCount} smoke campaign(s)`);
  console.log(`[cleanup] removed ${communities.rowCount} empty generated community(ies)`);

  const remaining = await client.query(`SELECT count(*)::int AS n FROM "User"`);
  console.log(`[cleanup] ${remaining.rows[0].n} user(s) remain`);
}

main()
  .catch(async (error) => {
    try {
      await client.query("ROLLBACK");
    } catch {}
    console.error("[cleanup] failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end().catch(() => {});
  });
