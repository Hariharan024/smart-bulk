import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { PRODUCT_IMAGES } from "./product-images.js";
import { SERVICE_IMAGES } from "./service-images.js";

const prisma = new PrismaClient();

const days = (count) => new Date(Date.now() + count * 24 * 60 * 60 * 1000);
const ago = (count) => new Date(Date.now() - count * 24 * 60 * 60 * 1000);

async function main() {
  console.log("[seed] clearing existing data");
  await prisma.payment.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.campaignParticipant.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.serviceEnquiry.deleteMany();
  await prisma.address.deleteMany();
  await prisma.serviceProvider.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.user.deleteMany();
  await prisma.community.deleteMany();

  console.log("[seed] communities");
  const green = await prisma.community.create({
    data: { name: "Green Meadows", pinCode: "600001", area: "Anna Nagar", city: "Chennai" },
  });
  const lake = await prisma.community.create({
    data: { name: "Lakeview Residency", pinCode: "600042", area: "Adyar", city: "Chennai" },
  });
  await prisma.community.create({
    data: { name: "Palm Grove Enclave", pinCode: "600096", area: "Velachery", city: "Chennai" },
  });

  console.log("[seed] users");
  const residentHash = await bcrypt.hash("Resident@123", 10);
  const adminHash = await bcrypt.hash("Admin@12345", 10);

  await prisma.user.create({
    data: {
      name: "Harikaran Admin",
      username: "admin",
      email: "admin@communitybuy.in",
      phone: "9876500001",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  const priya = await prisma.user.create({
    data: {
      name: "Priya Raman",
      username: "priya",
      email: "priya@example.com",
      phone: "9876500002",
      address: "Flat 4B, Green Meadows, Anna Nagar, Chennai",
      passwordHash: residentHash,
      pinCode: "600001",
      communityId: green.id,
    },
  });
  const rahul = await prisma.user.create({
    data: {
      name: "Rahul Menon",
      username: "rahul",
      email: "rahul@example.com",
      phone: "9876500003",
      address: "Flat 2A, Green Meadows, Anna Nagar, Chennai",
      passwordHash: residentHash,
      pinCode: "600001",
      communityId: green.id,
    },
  });
  const meena = await prisma.user.create({
    data: {
      name: "Meena Iyer",
      username: "meena",
      email: "meena@example.com",
      phone: "9876500004",
      address: "Flat 7C, Green Meadows, Anna Nagar, Chennai",
      passwordHash: residentHash,
      pinCode: "600001",
      communityId: green.id,
    },
  });
  const arjun = await prisma.user.create({
    data: {
      name: "Arjun Nair",
      username: "arjun",
      email: "arjun@example.com",
      phone: "9876500005",
      address: "Tower 1, Lakeview Residency, Adyar, Chennai",
      passwordHash: residentHash,
      pinCode: "600042",
      communityId: lake.id,
    },
  });
  const divya = await prisma.user.create({
    data: {
      name: "Divya Krishnan",
      username: "divya",
      email: "divya@example.com",
      phone: "9876500006",
      address: "Tower 3, Lakeview Residency, Adyar, Chennai",
      passwordHash: residentHash,
      pinCode: "600042",
      communityId: lake.id,
    },
  });

  console.log("[seed] catalog");
  const staples = await prisma.category.create({
    data: { name: "Staples", slug: "staples", icon: "🌾", description: "Rice, atta, dal and cooking oil" },
  });
  const fresh = await prisma.category.create({
    data: { name: "Fresh Produce", slug: "fresh-produce", icon: "🥬", description: "Vegetables and fruit, sourced weekly" },
  });
  const dairy = await prisma.category.create({
    data: { name: "Dairy & Eggs", slug: "dairy-eggs", icon: "🥛", description: "Milk, curd, paneer and eggs" },
  });
  const snacks = await prisma.category.create({
    data: { name: "Snacks", slug: "snacks", icon: "🍪", description: "Biscuits and savoury snacks" },
  });
  const household = await prisma.category.create({
    data: { name: "Household", slug: "household", icon: "🧴", description: "Cleaning and laundry supplies" },
  });
  const personal = await prisma.category.create({
    data: { name: "Personal Care", slug: "personal-care", icon: "🧼", description: "Everyday bath and oral care" },
  });

  const productData = [
    ["Sona Masoori Rice", "India Gate", "25 kg bag", 1299, 1450, "🍚", staples.id, "Everyday medium-grain rice for a family of four."],
    ["Whole Wheat Atta", "Aashirvaad", "10 kg pack", 420, 475, "🌾", staples.id, "Stone-ground whole wheat flour."],
    ["Toor Dal", "Tata Sampann", "5 kg pack", 640, 720, "🫘", staples.id, "Unpolished split pigeon peas."],
    ["Sunflower Oil", "Fortune", "5 L can", 720, 810, "🌻", staples.id, "Refined sunflower cooking oil."],
    ["Groundnut Oil", "Idhayam", "5 L can", 1150, 1290, "🥜", staples.id, "Cold-pressed groundnut oil."],
    ["Tomatoes", "Local farm", "1 kg", 38, 45, "🍅", fresh.id, "Farm-fresh tomatoes, graded and packed."],
    ["Onions", "Local farm", "1 kg", 32, 40, "🧅", fresh.id, "Nashik onions, firm and dry."],
    ["Potatoes", "Local farm", "1 kg", 30, 36, "🥔", fresh.id, "Washed potatoes."],
    ["Bananas", "Local farm", "1 dozen", 60, 70, "🍌", fresh.id, "Ripe Robusta bananas."],
    ["Milk", "Aavin", "1 L pouch", 58, 62, "🥛", dairy.id, "Toned milk, delivered chilled."],
    ["Curd", "Aavin", "500 g tub", 40, 45, "🥣", dairy.id, "Fresh set curd."],
    ["Paneer", "Amul", "200 g pack", 95, 110, "🧀", dairy.id, "Fresh cottage cheese block."],
    ["Eggs", "Farm fresh", "30 pack", 210, 240, "🥚", dairy.id, "Grade A table eggs."],
    ["Biscuits Family Pack", "Britannia", "800 g", 120, 140, "🍪", snacks.id, "Assorted tea-time biscuits."],
    ["Mixture", "A2B", "500 g", 110, 125, "🥨", snacks.id, "Crunchy South Indian savoury mix."],
    ["Detergent Powder", "Surf Excel", "4 kg pack", 380, 430, "🧺", household.id, "Front-load and top-load detergent."],
    ["Dishwash Liquid", "Vim", "1 L bottle", 180, 205, "🫧", household.id, "Lemon-scented dishwash gel."],
    ["Floor Cleaner", "Lizol", "2 L bottle", 250, 285, "🧹", household.id, "Disinfectant floor cleaner."],
    ["Bath Soap", "Dove", "6 pack", 240, 270, "🧼", personal.id, "Moisturising cream bathing bars."],
    ["Toothpaste", "Colgate", "200 g tube", 120, 135, "🪥", personal.id, "Strong teeth, fresh breath."],
    ["Basmati Rice", "Daawat", "5 kg bag", 780, 900, "🍛", staples.id, "Long-grain aged basmati for biryani and pulao."],
    ["Chana Dal", "Tata Sampann", "2 kg pack", 260, 300, "🫛", staples.id, "Unpolished Bengal gram split."],
    ["Maida", "Pillsbury", "2 kg pack", 120, 140, "🥖", staples.id, "Fine refined wheat flour for baking."],
    ["Carrots", "Local farm", "1 kg", 45, 55, "🥕", fresh.id, "Sweet Ooty carrots, washed and graded."],
    ["Green Chillies", "Local farm", "250 g", 22, 30, "🌶️", fresh.id, "Fresh medium-hot green chillies."],
    ["Apples", "Himachal farm", "1 kg", 180, 210, "🍎", fresh.id, "Crisp Shimla apples, hand-picked."],
    ["Butter", "Amul", "500 g", 290, 320, "🧈", dairy.id, "Salted table butter, chilled delivery."],
    ["Ghee", "Aavin", "500 ml", 340, 380, "🫙", dairy.id, "Pure cow ghee in a sealed jar."],
    ["Instant Noodles", "Maggi", "12 pack", 168, 192, "🍜", snacks.id, "Masala instant noodles family pack."],
    ["Toilet Cleaner", "Harpic", "1 L", 195, 220, "🚽", household.id, "Thick disinfectant toilet cleaner."],
    ["Shampoo", "Clinic Plus", "650 ml", 285, 320, "🧴", personal.id, "Strong and long health shampoo."],
    ["Handwash", "Dettol", "750 ml", 210, 240, "🧴", personal.id, "pH-balanced liquid handwash refill."],
  ];

  const products = {};
  for (const [name, brand, unit, price, mrp, imageEmoji, categoryId, description] of productData) {
    products[name] = await prisma.product.create({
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
  }

  console.log("[seed] services");
  await prisma.serviceProvider.createMany({
    data: [
      {
        name: "SparkleHome Deep Cleaning",
        category: "Cleaning",
        description: "Two-person crew, eco-friendly supplies, 4-hour deep clean.",
        basePrice: 1499,
        unit: "per visit",
        rating: 4.8,
        imageUrl: SERVICE_IMAGES["SparkleHome Deep Cleaning"],
      },
      {
        name: "CoolCare AC Service",
        category: "Appliance",
        description: "Jet wash, gas check and filter replacement for split units.",
        basePrice: 599,
        unit: "per unit",
        rating: 4.7,
        imageUrl: SERVICE_IMAGES["CoolCare AC Service"],
      },
      {
        name: "FixIt Local Plumbing",
        category: "Repairs",
        description: "Leak fixes, tap and bathroom fittings, same-day slots.",
        basePrice: 299,
        unit: "per visit",
        rating: 4.6,
        imageUrl: SERVICE_IMAGES["FixIt Local Plumbing"],
      },
      {
        name: "GreenThumb Garden Care",
        category: "Garden",
        description: "Lawn trim, hedge shaping and seasonal planting.",
        basePrice: 799,
        unit: "per visit",
        rating: 4.5,
        imageUrl: SERVICE_IMAGES["GreenThumb Garden Care"],
      },
      {
        name: "BrightSpark Electricals",
        category: "Repairs",
        description: "Wiring checks, fan and light installation, safety audit.",
        basePrice: 349,
        unit: "per visit",
        rating: 4.4,
        imageUrl: SERVICE_IMAGES["BrightSpark Electricals"],
      },
      {
        name: "FreshFold Laundry",
        category: "Cleaning",
        description: "Wash, dry and iron with free pickup inside your community.",
        basePrice: 249,
        unit: "per 5 kg",
        rating: 4.6,
        imageUrl: SERVICE_IMAGES["FreshFold Laundry"],
      },
    ],
  });

  console.log("[seed] addresses");
  await prisma.address.createMany({
    data: [
      {
        userId: priya.id,
        label: "Home",
        line1: "Flat 4B, Green Meadows",
        line2: "Anna Nagar West",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600001",
        phone: "9876500002",
        isDefault: true,
      },
      {
        userId: priya.id,
        label: "Office",
        line1: "2nd Floor, Tidel Park",
        line2: "Taramani",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600113",
        phone: "9876500002",
      },
      {
        userId: arjun.id,
        label: "Home",
        line1: "Tower 1, Lakeview Residency",
        line2: "Adyar",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600042",
        phone: "9876500005",
        isDefault: true,
      },
    ],
  });

  console.log("[seed] suppliers");
  const balaji = await prisma.supplier.create({
    data: {
      name: "Sri Balaji Traders",
      contactName: "R. Balaji",
      email: "sales@sribalajitraders.in",
      phone: "9840012345",
      city: "Chennai",
    },
  });
  const annai = await prisma.supplier.create({
    data: {
      name: "Annai Wholesale Depot",
      contactName: "S. Kavitha",
      email: "orders@annaiwholesale.in",
      phone: "9840054321",
      city: "Chennai",
    },
  });
  const metro = await prisma.supplier.create({
    data: {
      name: "Metro Home Care Distributors",
      contactName: "V. Suresh",
      email: "hello@metrohomecare.in",
      phone: "9840098765",
      city: "Chennai",
    },
  });
  await prisma.supplier.create({
    data: {
      name: "Tamil Nadu Agro Supplies",
      contactName: "M. Selvam",
      email: "contact@tnagro.in",
      phone: "9840034567",
      city: "Coimbatore",
    },
  });

  console.log("[seed] campaigns");
  const riceCampaign = await prisma.campaign.create({
    data: {
      code: "CMP-RICE-2501",
      title: "Sona Masoori Rice — 25 kg bulk buy",
      description:
        "Pool the community's monthly rice requirement and unlock the wholesale rate from Sri Balaji Traders.",
      productId: products["Sona Masoori Rice"].id,
      communityId: green.id,
      targetQuantity: 40,
      unitPrice: 1120,
      status: "OPEN",
      deadline: days(12),
      createdById: (await prisma.user.findFirst({ where: { role: "ADMIN" } })).id,
      participants: {
        create: [
          { userId: priya.id, quantity: 2 },
          { userId: rahul.id, quantity: 1 },
          { userId: meena.id, quantity: 3 },
        ],
      },
    },
  });

  const oilCampaign = await prisma.campaign.create({
    data: {
      code: "CMP-OIL-2502",
      title: "Sunflower Oil — 5 L monthly pool",
      description:
        "The Adyar cluster has reached quorum. Supplier quotations are being compared before the order is placed.",
      productId: products["Sunflower Oil"].id,
      communityId: lake.id,
      targetQuantity: 30,
      unitPrice: 640,
      status: "QUORUM_REACHED",
      deadline: days(5),
      createdById: (await prisma.user.findFirst({ where: { role: "ADMIN" } })).id,
      participants: {
        create: [
          { userId: arjun.id, quantity: 15 },
          { userId: divya.id, quantity: 15 },
        ],
      },
    },
  });

  const detergentCampaign = await prisma.campaign.create({
    data: {
      code: "CMP-DETERGENT-2503",
      title: "Detergent Powder — 4 kg community pack",
      description:
        "Three suppliers have quoted. Compare unit price, lead time and validity, then select the winning quotation.",
      productId: products["Detergent Powder"].id,
      communityId: green.id,
      targetQuantity: 25,
      unitPrice: 310,
      status: "OPEN",
      deadline: days(8),
      createdById: (await prisma.user.findFirst({ where: { role: "ADMIN" } })).id,
      participants: {
        create: [
          { userId: priya.id, quantity: 4 },
          { userId: meena.id, quantity: 6 },
        ],
      },
    },
  });

  await prisma.quotation.createMany({
    data: [
      {
        campaignId: detergentCampaign.id,
        supplierId: balaji.id,
        unitPrice: 312,
        leadTimeDays: 3,
        validUntil: days(10),
        notes: "Free delivery above 20 packs.",
      },
      {
        campaignId: detergentCampaign.id,
        supplierId: annai.id,
        unitPrice: 298,
        leadTimeDays: 5,
        validUntil: days(7),
        notes: "Best price, delivery in two batches.",
      },
      {
        campaignId: detergentCampaign.id,
        supplierId: metro.id,
        unitPrice: 305,
        leadTimeDays: 2,
        validUntil: days(9),
        notes: "Fastest delivery, includes replacement guarantee.",
      },
      {
        campaignId: oilCampaign.id,
        supplierId: annai.id,
        unitPrice: 632,
        leadTimeDays: 4,
        validUntil: days(6),
        notes: "Includes doorstep unloading.",
      },
      {
        campaignId: oilCampaign.id,
        supplierId: balaji.id,
        unitPrice: 645,
        leadTimeDays: 2,
        validUntil: days(5),
        notes: "Two-day dispatch.",
      },
    ],
  });

  console.log("[seed] sample orders");
  const priyaOrder = await prisma.order.create({
    data: {
      code: "ORD-DEMO-1001",
      userId: priya.id,
      communityId: green.id,
      type: "INDIVIDUAL",
      status: "DELIVERED",
      paymentStatus: "PAID",
      paymentMethod: "SIMULATED_UPI",
      totalAmount: 1415,
      deliveryAddress: priya.address,
      placedAt: ago(4),
      items: {
        create: [
          {
            productId: products["Sona Masoori Rice"].id,
            name: "Sona Masoori Rice",
            unit: "25 kg bag",
            unitPrice: 1299,
            quantity: 1,
            lineTotal: 1299,
          },
          {
            productId: products["Milk"].id,
            name: "Milk",
            unit: "1 L pouch",
            unitPrice: 58,
            quantity: 2,
            lineTotal: 116,
          },
        ],
      },
      payment: {
        create: {
          amount: 1415,
          method: "SIMULATED_UPI",
          status: "PAID",
          reference: "PAY-DEMO-1001",
          paidAt: ago(4),
        },
      },
      delivery: {
        create: {
          status: "DELIVERED",
          agentName: "Suresh",
          trackingNote: "Handed to resident at the gate",
          deliveredAt: ago(3),
        },
      },
    },
  });

  await prisma.order.create({
    data: {
      code: "ORD-DEMO-1002",
      userId: rahul.id,
      communityId: green.id,
      type: "INDIVIDUAL",
      status: "OUT_FOR_DELIVERY",
      paymentStatus: "PAID",
      paymentMethod: "SIMULATED_CARD",
      totalAmount: 630,
      deliveryAddress: rahul.address,
      placedAt: ago(1),
      items: {
        create: [
          {
            productId: products["Whole Wheat Atta"].id,
            name: "Whole Wheat Atta",
            unit: "10 kg pack",
            unitPrice: 420,
            quantity: 1,
            lineTotal: 420,
          },
          {
            productId: products["Eggs"].id,
            name: "Eggs",
            unit: "30 pack",
            unitPrice: 210,
            quantity: 1,
            lineTotal: 210,
          },
        ],
      },
      payment: {
        create: {
          amount: 630,
          method: "SIMULATED_CARD",
          status: "PAID",
          reference: "PAY-DEMO-1002",
          paidAt: ago(1),
        },
      },
      delivery: {
        create: {
          status: "OUT_FOR_DELIVERY",
          agentName: "Karthik",
          trackingNote: "Two stops away",
        },
      },
    },
  });

  await prisma.order.create({
    data: {
      code: "ORD-DEMO-1003",
      userId: meena.id,
      communityId: green.id,
      type: "INDIVIDUAL",
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
      paymentMethod: "CASH_ON_DELIVERY",
      totalAmount: 380,
      deliveryAddress: meena.address,
      placedAt: ago(0),
      items: {
        create: [
          {
            productId: products["Detergent Powder"].id,
            name: "Detergent Powder",
            unit: "4 kg pack",
            unitPrice: 380,
            quantity: 1,
            lineTotal: 380,
          },
        ],
      },
      delivery: { create: { status: "ASSIGNED", agentName: "Suresh" } },
    },
  });

  await prisma.cartItem.createMany({
    data: [
      { userId: priya.id, productId: products["Tomatoes"].id, quantity: 2 },
      { userId: priya.id, productId: products["Milk"].id, quantity: 3 },
    ],
  });

  console.log("[seed] done");
  console.log("  admin    admin@communitybuy.in / Admin@12345");
  console.log("  resident priya@example.com    / Resident@123");
  console.log("  PIN codes: 600001 Green Meadows, 600042 Lakeview, 600096 Palm Grove");
  console.log("  campaigns:", riceCampaign.code, oilCampaign.code, detergentCampaign.code);
  console.log("  sample order:", priyaOrder.code);
}

main()
  .catch((error) => {
    console.error("[seed] failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
