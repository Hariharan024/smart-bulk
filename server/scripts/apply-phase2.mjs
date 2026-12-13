/**
 * Non-destructive Phase 2 backfill: adds the expanded catalogue to an
 * existing database without touching orders, carts, addresses or users.
 *
 * Safe to run repeatedly — products are matched by name.
 */
import { PrismaClient } from "@prisma/client";

import { PRODUCT_IMAGES } from "../prisma/product-images.js";

const prisma = new PrismaClient();

const NEW_PRODUCTS = [
  ["Basmati Rice", "Daawat", "5 kg bag", 780, 900, "🍛", "staples", "Long-grain aged basmati for biryani and pulao."],
  ["Chana Dal", "Tata Sampann", "2 kg pack", 260, 300, "🫛", "staples", "Unpolished Bengal gram split."],
  ["Maida", "Pillsbury", "2 kg pack", 120, 140, "🥖", "staples", "Fine refined wheat flour for baking."],
  ["Carrots", "Local farm", "1 kg", 45, 55, "🥕", "fresh-produce", "Sweet Ooty carrots, washed and graded."],
  ["Green Chillies", "Local farm", "250 g", 22, 30, "🌶️", "fresh-produce", "Fresh medium-hot green chillies."],
  ["Apples", "Himachal farm", "1 kg", 180, 210, "🍎", "fresh-produce", "Crisp Shimla apples, hand-picked."],
  ["Butter", "Amul", "500 g", 290, 320, "🧈", "dairy-eggs", "Salted table butter, chilled delivery."],
  ["Ghee", "Aavin", "500 ml", 340, 380, "🫙", "dairy-eggs", "Pure cow ghee in a sealed jar."],
  ["Instant Noodles", "Maggi", "12 pack", 168, 192, "🍜", "snacks", "Masala instant noodles family pack."],
  ["Toilet Cleaner", "Harpic", "1 L", 195, 220, "🚽", "household", "Thick disinfectant toilet cleaner."],
  ["Shampoo", "Clinic Plus", "650 ml", 285, 320, "🧴", "personal-care", "Strong and long health shampoo."],
  ["Handwash", "Dettol", "750 ml", 210, 240, "🧴", "personal-care", "pH-balanced liquid handwash refill."],
];

const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
const bySlug = new Map(categories.map((row) => [row.slug, row.id]));

let created = 0;
for (const [name, brand, unit, price, mrp, imageEmoji, categorySlug, description] of NEW_PRODUCTS) {
  const existing = await prisma.product.findFirst({ where: { name } });
  if (existing) continue;

  const categoryId = bySlug.get(categorySlug);
  if (!categoryId) {
    console.warn(`[phase2] missing category ${categorySlug} for ${name}`);
    continue;
  }

  await prisma.product.create({
    data: {
      name,
      brand,
      unit,
      price,
      mrp,
      imageEmoji,
      categoryId,
      description,
      imageUrl: PRODUCT_IMAGES[name] ?? null,
    },
  });
  created += 1;
}

const total = await prisma.product.count();
console.log(`[phase2] products created: ${created}, catalogue total: ${total}`);
await prisma.$disconnect();
