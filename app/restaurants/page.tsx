import { Restaurant } from "@prisma/client";
import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import { db } from "@/app/_lib/prisma";

interface RestaurantsPageProps {
  searchParams: { search?: string | string[] };
}

const renderItem = (restaurant: Restaurant) => (
  <RestaurantItem
    key={restaurant.id}
    restaurant={restaurant}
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

  return (
    <ListPage
      title="Restaurantes Encontrados"
      data={restaurants}
      renderItem={renderItem}
      className="flex flex-col"
    />
  );
};

export default RestaurantsPage;
