import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/app/_lib/prisma";
import { productCardSelect } from "@/app/_lib/product";
import {
  getRestaurantCards,
  restaurantSummarySelect,
} from "@/app/_lib/restaurant";
import RestaurantImage from "./_components/restaurant_image";
import RestaurantInfo from "./_components/restaurant_info";
import RestaurantProducts from "./_components/restaurant_products";

interface RestaurantsPageProps {
  params: {
    id: string;
  };
}

const getRestaurant = cache((id: string) =>
  db.restaurant.findUnique({
    where: { id },
    select: {
      ...restaurantSummarySelect,
      categories: { select: { id: true, name: true } },
    },
  }),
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

  const [[{ isFavorite, rating }], products] = await Promise.all([
    getRestaurantCards([restaurant]),
    db.product.findMany({
      where: {
        restaurantId: id,
        categoryId: { in: restaurant.categories.map(({ id }) => id) },
      },
      select: { ...productCardSelect, categoryId: true },
    }),
  ]);

  return (
    <div>
      <div className="md:grid md:grid-cols-2 md:items-center md:gap-6 md:px-5 md:pt-6">
        <RestaurantImage restaurant={restaurant} isFavorite={isFavorite} />
        <RestaurantInfo restaurant={restaurant} rating={rating} />
      </div>

      <RestaurantProducts
        restaurantId={id}
        categories={restaurant.categories}
        products={products}
      />
    </div>
  );
};

export default RestaurantsPage;
