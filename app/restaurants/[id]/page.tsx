import { notFound } from "next/navigation";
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

const RestaurantsPage = async ({ params: { id } }: RestaurantsPageProps) => {
  const restaurant = await db.restaurant.findUnique({
    where: {
      id,
    },
    include: {
      categories: true,
    },
  });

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
