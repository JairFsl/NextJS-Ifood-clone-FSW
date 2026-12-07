import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/app/_lib/prisma";
import { getRestaurantCards } from "@/app/_lib/restaurant";
import { serialize } from "@/app/_lib/serialize";
import RestaurantDetails from "./_components/restaurant_details";
import RestaurantImage from "./_components/restaurant_image";

interface RestaurantsPageProps {
  params: {
    id: string;
  };
}

const getRestaurant = cache((id: string) =>
  db.restaurant.findUnique({ where: { id }, include: { categories: true } }),
);

export const generateMetadata = async ({
  params: { id },
}: RestaurantsPageProps): Promise<Metadata> => {
  const restaurant = await getRestaurant(id);
  if (!restaurant) return {};

  return {
    title: restaurant.name,
    openGraph: { images: [restaurant.imageUrl] },
  };
};

const RestaurantsPage = async ({ params: { id } }: RestaurantsPageProps) => {
  const restaurant = await getRestaurant(id);

  if (!restaurant) return notFound();

  const [{ isFavorite, rating }] = await getRestaurantCards([restaurant]);
  const serializedRestaurant = serialize(restaurant);

  return (
    <div>
      <RestaurantImage
        restaurant={serializedRestaurant}
        isFavorite={isFavorite}
      />

      <RestaurantDetails restaurant={serializedRestaurant} rating={rating} />
    </div>
  );
};

export default RestaurantsPage;
