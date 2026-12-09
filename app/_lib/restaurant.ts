import { cache } from "react";
import { Prisma } from "@prisma/client";
import { getSession } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";

export const restaurantSummarySelect = {
  id: true,
  name: true,
  imageUrl: true,
  deliveryFee: true,
  deliveryTimeMinutes: true,
} satisfies Prisma.RestaurantSelect;

export type RestaurantSummary = Prisma.RestaurantGetPayload<{
  select: typeof restaurantSummarySelect;
}>;

export interface RestaurantCard {
  restaurant: RestaurantSummary;
  isFavorite: boolean;
  rating: number | null;
}

/** Restaurants with a delivery fee up to R$ 5, shown as the recommended ones. */
export const getRecommendedRestaurants = (take?: number) =>
  db.restaurant.findMany({
    where: { deliveryFee: { lte: 5 } },
    select: restaurantSummarySelect,
    take,
  });

export const getFavoriteRestaurantIds = cache(async () => {
  const session = await getSession();
  if (!session?.user) return new Set<string>();

  const favorites = await db.favoriteRestaurants.findMany({
    where: { userId: session.user.id },
    select: { restaurantId: true },
  });
  return new Set(favorites.map(({ restaurantId }) => restaurantId));
});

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

/** Restaurants with the viewer's favorite state and their average rating. */
export async function getRestaurantCards(
  restaurants: RestaurantSummary[],
): Promise<RestaurantCard[]> {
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
