import { cache } from "react";
import { Restaurant } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";

export interface RestaurantCard<T extends Restaurant = Restaurant> {
  restaurant: T;
  isFavorite: boolean;
  rating: number | null;
}

/** Ids of the signed-in user's favorite restaurants; empty for visitors. Runs once per request. */
export const getFavoriteRestaurantIds = cache(async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return new Set<string>();

  const favorites = await db.favoriteRestaurants.findMany({
    where: { userId: session.user.id },
    select: { restaurantId: true },
  });
  return new Set(favorites.map(({ restaurantId }) => restaurantId));
});

/** Average review rating of each restaurant that has reviews. */
export async function getRestaurantRatings(restaurantIds: string[]) {
  if (restaurantIds.length === 0) return new Map<string, number>();

  const ratings = await db.restaurantReview.groupBy({
    by: ["restaurantId"],
    where: { restaurantId: { in: restaurantIds } },
    _avg: { rating: true },
  });
  return new Map(
    ratings.map(({ restaurantId, _avg }) => [restaurantId, _avg.rating ?? 0]),
  );
}

/** Adds the viewer's favorite state and the average rating to each restaurant of a list. */
export async function getRestaurantCards<T extends Restaurant>(
  restaurants: T[],
): Promise<RestaurantCard<T>[]> {
  const [favoriteIds, ratings] = await Promise.all([
    getFavoriteRestaurantIds(),
    getRestaurantRatings(restaurants.map(({ id }) => id)),
  ]);

  return restaurants.map((restaurant) => ({
    restaurant,
    isFavorite: favoriteIds.has(restaurant.id),
    rating: ratings.get(restaurant.id) ?? null,
  }));
}
