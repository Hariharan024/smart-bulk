import { Prisma } from "@prisma/client";

/**
 * Recursively turn Prisma Decimal values into plain numbers and Dates into
 * ISO strings so every response is predictable for the web and mobile clients.
 */
export function plain(value) {
  if (value === null || value === undefined) return value;
  if (Prisma.Decimal.isDecimal(value)) return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(plain);
  if (typeof value === "object") {
    const output = {};
    for (const [key, entry] of Object.entries(value)) {
      output[key] = plain(entry);
    }
    return output;
  }
  return value;
}
