import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/app/_lib/prisma";
import { getRestaurantCards } from "@/app/_lib/restaurant";
import { serialize } from "@/app/_lib/serialize";
import RestaurantImage from "./_components/restaurant_image";
import RestaurantInfo from "./_components/restaurant_info";
import RestaurantProducts from "./_components/restaurant_products";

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
      <div className="md:grid md:grid-cols-2 md:items-center md:gap-6 md:px-5 md:pt-6">
        <RestaurantImage
          restaurant={serializedRestaurant}
          isFavorite={isFavorite}
        />
        <RestaurantInfo restaurant={serializedRestaurant} rating={rating} />
      </div>

      <RestaurantProducts restaurant={serializedRestaurant} />
    </div>
  );
};

export default RestaurantsPage;
