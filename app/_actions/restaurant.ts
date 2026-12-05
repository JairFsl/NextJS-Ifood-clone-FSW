"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";

interface ToggleFavoriteRestaurantInput {
  restaurantId: string;
  callbackPath?: string;
}

export type ToggleFavoriteRestaurantResult =
  | { ok: true }
  | { ok: false; error: "UNAUTHENTICATED" | "INVALID_RESTAURANT" };

/** Adds the restaurant to the signed-in user's favorites, or removes it if it is already there. */
export const toggleFavoriteRestaurant = async ({
  restaurantId,
  callbackPath,
}: ToggleFavoriteRestaurantInput): Promise<ToggleFavoriteRestaurantResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };

  if (typeof restaurantId !== "string" || !restaurantId) {
    return { ok: false, error: "INVALID_RESTAURANT" };
  }

  const userId = session.user.id;
  const { count: removed } = await db.favoriteRestaurants.deleteMany({
    where: { userId, restaurantId },
  });

  if (removed === 0) {
    const restaurant = await db.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });
    if (!restaurant) return { ok: false, error: "INVALID_RESTAURANT" };

    await db.favoriteRestaurants.create({ data: { userId, restaurantId } });
  }

  const isLocalPath =
    typeof callbackPath === "string" && callbackPath.startsWith("/");
  revalidatePath(isLocalPath ? callbackPath : "/");

  return { ok: true };
};
