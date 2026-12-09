import { Metadata } from "next";
import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import { requireSession } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import {
  getRestaurantRatings,
  RestaurantCard,
  restaurantSummarySelect,
} from "@/app/_lib/restaurant";

const renderRestaurant = (card: RestaurantCard) => (
  <RestaurantItem
    key={card.restaurant.id}
    {...card}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Restaurantes Favoritos" };

const FavoriteRestaurantsPage = async () => {
  const session = await requireSession("/favoriteRestaurants");

  const favorites = await db.favoriteRestaurants.findMany({
    where: { userId: session.user.id },
    select: { restaurant: { select: restaurantSummarySelect } },
    orderBy: { createdAt: "desc" },
  });
  const ratings = await getRestaurantRatings(
    favorites.map(({ restaurant }) => restaurant.id),
  );

  const cards: RestaurantCard[] = favorites.map(({ restaurant }) => ({
    restaurant,
    isFavorite: true,
    rating: ratings.get(restaurant.id) ?? null,
  }));

  return (
    <ListPage
      title="Restaurantes Favoritos"
      emptyMessage="Você ainda não favoritou nenhum restaurante."
      data={cards}
      renderItem={renderRestaurant}
      layout="restaurants"
    />
  );
};

export default FavoriteRestaurantsPage;
