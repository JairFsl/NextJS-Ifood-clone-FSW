import { Metadata } from "next";
import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import { db } from "@/app/_lib/prisma";
import {
  getRestaurantCards,
  RestaurantCard,
  restaurantSummarySelect,
} from "@/app/_lib/restaurant";
import { escapeLikePattern } from "@/app/_lib/utils";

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

const getSearchTerm = ({ search }: RestaurantsPageProps["searchParams"]) =>
  typeof search === "string" ? search.trim() : "";

export const generateMetadata = ({
  searchParams,
}: RestaurantsPageProps): Metadata => {
  const search = getSearchTerm(searchParams);
  return { title: search ? `Busca por "${search}"` : "Busca" };
};

const RestaurantsPage = async ({ searchParams }: RestaurantsPageProps) => {
  const search = getSearchTerm(searchParams);

  const restaurants = search
    ? await db.restaurant.findMany({
        where: {
          name: { contains: escapeLikePattern(search), mode: "insensitive" },
        },
        select: restaurantSummarySelect,
      })
    : [];

  const cards = await getRestaurantCards(restaurants);

  return (
    <ListPage
      title="Restaurantes Encontrados"
      emptyMessage={
        search
          ? "Nenhum restaurante encontrado."
          : "Digite o nome de um restaurante para buscar."
      }
      data={cards}
      renderItem={renderItem}
      layout="restaurants"
    />
  );
};

export default RestaurantsPage;
