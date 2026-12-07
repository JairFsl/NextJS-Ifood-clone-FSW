import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import RestaurantItem from "@/app/_components/restaurant_item";
import ListPage from "@/app/_components/vertical_list";
import { authOptions } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import { getRestaurantCards, RestaurantCard } from "@/app/_lib/restaurant";

const renderRestaurant = (card: RestaurantCard) => (
  <RestaurantItem
    key={card.restaurant.id}
    {...card}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Restaurantes Favoritos" };

const FavoriteRestaurantsPage = async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/");

  const favorites = await db.favoriteRestaurants.findMany({
    where: { userId: session.user.id },
    select: { restaurant: true },
    orderBy: { createdAt: "desc" },
  });

  const cards = await getRestaurantCards(
    favorites.map(({ restaurant }) => restaurant),
  );

  return (
    <ListPage
      title="Restaurantes Favoritos"
      emptyMessage="Você ainda não favoritou nenhum restaurante."
      data={cards}
      renderItem={renderRestaurant}
      className="flex flex-col"
    />
  );
};

export default FavoriteRestaurantsPage;
