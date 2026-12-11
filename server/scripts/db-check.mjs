import pg from "pg";

const client = new pg.Client({
  host: "localhost",
  port: 5432,
  user: "postgres",
  password: "postgres",
  database: "smartbulk",
});

await client.connect();
const tables = await client.query(
  "select tablename from pg_tables where schemaname = 'public' order by tablename"
);
const counts = await client.query(
  "select relname as table, n_live_tup as rows from pg_stat_user_tables order by relname"
);
console.log("tables:", tables.rows.map((r) => r.tablename).join(", "));
console.log("rows:", counts.rows.map((r) => `${r.table}=${r.rows}`).join(", "));
await client.end();
