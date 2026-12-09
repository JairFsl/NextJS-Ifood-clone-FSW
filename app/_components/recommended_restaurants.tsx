import {
  getRecommendedRestaurants,
  getRestaurantCards,
} from "@/app/_lib/restaurant";
import HorizontalList from "./horizontal_list";
import RestaurantItem from "./restaurant_item";

const PREVIEW_LIMIT = 10;

const RecommendedRestaurants = async () => {
  const cards = await getRestaurantCards(
    await getRecommendedRestaurants(PREVIEW_LIMIT),
  );

  return (
    <HorizontalList>
      {cards.map((card) => (
        <RestaurantItem key={card.restaurant.id} {...card} />
      ))}
    </HorizontalList>
  );
};

export default RecommendedRestaurants;
