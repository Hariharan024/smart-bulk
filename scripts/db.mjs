import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const databaseDir = path.join(root, ".pgdata");

const config = {
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: 5432,
  persistent: true,
};

const command = process.argv[2] || "start";

function createClient() {
  return new EmbeddedPostgres(config);
}

async function start() {
  const pgInstance = createClient();
  if (!fs.existsSync(path.join(databaseDir, "PG_VERSION"))) {
    console.log("[db] initialising cluster at", databaseDir);
    await pgInstance.initialise();
  }
  console.log("[db] starting PostgreSQL on port 5432");
  await pgInstance.start();
  await ensureDatabase();
  console.log("[db] ready: postgresql://postgres:postgres@localhost:5432/smartbulk");
  // Keep the process (and therefore the postgres server) alive.
  setInterval(() => {}, 1 << 30);
  const shutdown = async () => {
    console.log("[db] stopping");
    try { await pgInstance.stop(); } catch {}
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

async function ensureDatabase() {
  const { default: pg } = await import("pg");
  const client = new pg.Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "postgres",
    database: "postgres",
  });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'smartbulk'");
    if (rows.length === 0) {
      await client.query(
        "CREATE DATABASE smartbulk WITH ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0"
      );
      console.log("[db] created UTF-8 database smartbulk");
    }
  } finally {
    await client.end();
  }
}

async function stop() {
  const pg = createClient();
  try {
    await pg.stop();
    console.log("[db] stopped");
  } catch (error) {
    console.log("[db] stop failed:", error?.message || error);
    process.exitCode = 1;
  }
}

if (command === "start") {
  start().catch((error) => {
    console.error("[db] failed to start:", error);
    process.exit(1);
  });
} else if (command === "stop") {
  stop();
} else {
  console.log("usage: node scripts/db.mjs [start|stop]");
}
