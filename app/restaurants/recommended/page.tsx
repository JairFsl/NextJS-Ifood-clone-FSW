import { Metadata } from "next";
import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import {
  getRecommendedRestaurants,
  getRestaurantCards,
  RestaurantCard,
} from "@/app/_lib/restaurant";

const renderItem = (card: RestaurantCard) => (
  <RestaurantItem
    key={card.restaurant.id}
    {...card}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Restaurantes Recomendados" };

const RecommendedRestaurants = async () => {
  const cards = await getRestaurantCards(await getRecommendedRestaurants());

  return (
    <ListPage
      title="Restaurantes Recomendados"
      data={cards}
      renderItem={renderItem}
      layout="restaurants"
    />
  );
};

export default RecommendedRestaurants;
