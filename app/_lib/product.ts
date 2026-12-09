import { Prisma } from "@prisma/client";
import { db } from "@/app/_lib/prisma";

export const productCardSelect = {
  id: true,
  name: true,
  imageUrl: true,
  price: true,
  discountPercentage: true,
  restaurant: { select: { name: true } },
} satisfies Prisma.ProductSelect;

export type ProductCard = Prisma.ProductGetPayload<{
  select: typeof productCardSelect;
}>;

/** Discounted products, shown as the recommended offers. */
export const getRecommendedProducts = (take?: number) =>
  db.product.findMany({
    where: { discountPercentage: { gt: 0 } },
    select: productCardSelect,
    take,
  });
