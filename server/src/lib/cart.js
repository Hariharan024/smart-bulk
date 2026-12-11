import { prisma } from "./prisma.js";

export async function loadCart(userId) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        include: { category: { select: { id: true, name: true, slug: true, icon: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0
  );
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, subtotal: Math.round(subtotal * 100) / 100, count };
}
