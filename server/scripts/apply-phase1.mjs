/**
 * Non-destructive backfill for Phase 0/1 data:
 * - product image URLs
 * - service providers
 * - sample addresses for demo residents
 *
 * Safe to run repeatedly; it only fills what is missing.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function backfillProductImages() {
  const products = await prisma.product.findMany({
    where: { imageUrl: null },
    select: { id: true, name: true },
  });
  for (const product of products) {
    await prisma.product.update({
      where: { id: product.id },
      data: {
        imageUrl: `https://picsum.photos/seed/smartbulk-${slugify(product.name)}/480/360`,
      },
    });
  }
  return products.length;
}

const SERVICES = [
  ["SparkleHome Deep Cleaning", "Cleaning", "Two-person crew, eco-friendly supplies, 4-hour deep clean.", 1499, "per visit", 4.8],
  ["CoolCare AC Service", "Appliance", "Jet wash, gas check and filter replacement for split units.", 599, "per unit", 4.7],
  ["FixIt Local Plumbing", "Repairs", "Leak fixes, tap and bathroom fittings, same-day slots.", 299, "per visit", 4.6],
  ["GreenThumb Garden Care", "Garden", "Lawn trim, hedge shaping and seasonal planting.", 799, "per visit", 4.5],
  ["BrightSpark Electricals", "Repairs", "Wiring checks, fan and light installation, safety audit.", 349, "per visit", 4.4],
  ["FreshFold Laundry", "Cleaning", "Wash, dry and iron with free pickup inside your community.", 249, "per 5 kg", 4.6],
];

async function seedServices() {
  const existing = await prisma.serviceProvider.count();
  if (existing > 0) return 0;
  for (const [name, category, description, basePrice, unit, rating] of SERVICES) {
    await prisma.serviceProvider.create({
      data: {
        name,
        category,
        description,
        basePrice,
        unit,
        rating,
        imageUrl: `https://picsum.photos/seed/smartbulk-${slugify(name)}/480/360`,
      },
    });
  }
  return SERVICES.length;
}

const ADDRESSES = {
  priya: [
    { label: "Home", line1: "Flat 4B, Green Meadows", line2: "Anna Nagar West", city: "Chennai", state: "Tamil Nadu", pincode: "600001", phone: "9876500002", isDefault: true },
    { label: "Office", line1: "2nd Floor, Tidel Park", line2: "Taramani", city: "Chennai", state: "Tamil Nadu", pincode: "600113", phone: "9876500002" },
  ],
  arjun: [
    { label: "Home", line1: "Tower 1, Lakeview Residency", line2: "Adyar", city: "Chennai", state: "Tamil Nadu", pincode: "600042", phone: "9876500005", isDefault: true },
  ],
};

async function seedAddresses() {
  let created = 0;
  for (const [username, rows] of Object.entries(ADDRESSES)) {
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) continue;
    const count = await prisma.address.count({ where: { userId: user.id } });
    if (count > 0) continue;
    for (const row of rows) {
      await prisma.address.create({ data: { ...row, userId: user.id } });
      created += 1;
    }
  }
  return created;
}

const images = await backfillProductImages();
const services = await seedServices();
const addresses = await seedAddresses();
console.log(`[phase1] product images: ${images}, services: ${services}, addresses: ${addresses}`);
await prisma.$disconnect();
