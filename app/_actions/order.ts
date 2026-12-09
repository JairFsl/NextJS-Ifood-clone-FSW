"use server";

import { OrderStatus } from "@prisma/client";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/app/_lib/auth";
import {
  calculateOrderTotals,
  OrderItemInput,
  parseOrderItems,
} from "@/app/_lib/order";
import { db } from "@/app/_lib/prisma";

export type CreateOrderResult =
  | { ok: true }
  | { ok: false; error: "UNAUTHENTICATED" | "INVALID_ORDER" }
  | { ok: false; error: "UNAVAILABLE_PRODUCTS"; productIds: string[] };

/**
 * Creates an order for the signed-in user; prices and totals come from the database, never from the client.
 * Products that no longer exist (a cart saved before they left the menu) come back in UNAVAILABLE_PRODUCTS.
 */
export const createOrder = async (
  input: OrderItemInput[],
): Promise<CreateOrderResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };

  const items = parseOrderItems(input);
  if (!items) return { ok: false, error: "INVALID_ORDER" };

  const products = await db.product.findMany({
    where: { id: { in: items.map(({ productId }) => productId) } },
    select: {
      id: true,
      price: true,
      discountPercentage: true,
      restaurant: {
        select: { id: true, deliveryFee: true, deliveryTimeMinutes: true },
      },
    },
  });

  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );
  const unavailableIds = items
    .map(({ productId }) => productId)
    .filter((productId) => !productsById.has(productId));
  if (unavailableIds.length > 0) {
    return {
      ok: false,
      error: "UNAVAILABLE_PRODUCTS",
      productIds: unavailableIds,
    };
  }

  const orderItems = items.map(({ productId, quantity }) => ({
    ...productsById.get(productId)!,
    quantity,
  }));

  const restaurant = orderItems[0]?.restaurant;
  const isValidOrder =
    restaurant &&
    orderItems.every((item) => item.restaurant.id === restaurant.id);

  if (!isValidOrder) return { ok: false, error: "INVALID_ORDER" };

  await db.order.create({
    data: {
      userId: session.user.id,
      restaurantId: restaurant.id,
      deliveryFee: restaurant.deliveryFee,
      deliveryTime: restaurant.deliveryTimeMinutes,
      status: OrderStatus.CONFIRMED,
      ...calculateOrderTotals(orderItems, restaurant.deliveryFee),
      products: { createMany: { data: items } },
    },
  });

  revalidatePath("/orders");
  return { ok: true };
};
