import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import { db } from "@/app/_lib/prisma";
import { getRestaurantCards, RestaurantCard } from "@/app/_lib/restaurant";

interface RestaurantsPageProps {
  searchParams: { search?: string | string[] };
}

const renderItem = (card: RestaurantCard) => (
  <RestaurantItem
    key={card.restaurant.id}
    {...card}
    className="min-w-full max-w-full"
  />
);

const RestaurantsPage = async ({ searchParams }: RestaurantsPageProps) => {
  const search =
    typeof searchParams.search === "string" ? searchParams.search.trim() : "";

  const restaurants = search
    ? await db.restaurant.findMany({
        where: { name: { contains: search, mode: "insensitive" } },
      })
    : [];

  const cards = await getRestaurantCards(restaurants);

  return (
    <ListPage
      title="Restaurantes Encontrados"
      data={cards}
      renderItem={renderItem}
      className="flex flex-col"
    />
  );
};

export default RestaurantsPage;
