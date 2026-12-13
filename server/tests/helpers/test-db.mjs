/**
 * URL helpers for the automated test database.
 *
 * Tests never touch the demo database: the test URL is derived from
 * `DATABASE_URL` (or `TEST_DATABASE_URL`) and must contain the word "test".
 */

export function databaseName(urlString) {
  const name = new URL(urlString).pathname.replace(/^\//, "");
  if (!name) throw new Error("DATABASE_URL does not include a database name.");
  return name;
}

export function deriveTestUrl(baseUrl) {
  const url = new URL(baseUrl);
  const current = url.pathname.replace(/^\//, "");
  if (!current) throw new Error("DATABASE_URL does not include a database name.");
  url.pathname = current.endsWith("_test") ? `/${current}` : `/${current}_test`;
  return url.toString();
}

export function maintenanceUrl(urlString) {
  const url = new URL(urlString);
  url.pathname = "/postgres";
  return url.toString();
}

export function assertTestDatabase(urlString) {
  const name = databaseName(urlString);
  if (!/test/i.test(name)) {
    throw new Error(`Refusing to run tests against "${name}": database name must contain "test".`);
  }
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error(`Refusing to use "${name}": database name may only contain letters, numbers and underscores.`);
  }
  return name;
}
