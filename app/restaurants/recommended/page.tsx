import { Metadata } from "next";
import RestaurantItem from "@/app/_components/restaurant_item";
import { db } from "@/app/_lib/prisma";
import ListPage from "@/app/_components/vertical_list";
import { getRestaurantCards, RestaurantCard } from "@/app/_lib/restaurant";

const renderItem = (card: RestaurantCard) => (
  <RestaurantItem
    key={card.restaurant.id}
    {...card}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Restaurantes Recomendados" };

const RecommendedRestaurants = async () => {
  const restaurants = await db.restaurant.findMany({
    where: {
      deliveryFee: {
        lte: 5,
      },
    },

    include: {
      categories: true,
    },
  });

  const cards = await getRestaurantCards(restaurants);

  return (
    <ListPage
      title="Restaurantes Recomendados"
      data={cards}
      renderItem={renderItem}
      className="flex flex-col"
    />
  );
};

export default RecommendedRestaurants;
