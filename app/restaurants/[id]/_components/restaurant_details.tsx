import { AlarmClockIcon, BikeIcon, StarIcon } from "lucide-react";
import Image from "next/image";
import CartBanner from "@/app/restaurants/[id]/_components/cart_banner";
import HorizontalList from "@/app/_components/horizontal_list";
import { Badge } from "@/app/_components/ui/badge";
import { Card } from "@/app/_components/ui/card";
import { db } from "@/app/_lib/prisma";
import { formatRating } from "@/app/_lib/review";
import { formatPrice } from "@/app/_lib/utils";
import { RestaurantItemProps } from "@/app/_types/Restaurant/RestaurantItemProps.d";

const PRODUCTS_PER_LIST = 10;

interface RestaurantDetailsProps {
  restaurant: RestaurantItemProps;
  rating: number | null;
}

const RestaurantDetails = async ({
  restaurant,
  rating,
}: RestaurantDetailsProps) => {
  const products = await db.product.findMany({
    where: {
      restaurantId: restaurant.id,
      categoryId: { in: restaurant.categories.map((category) => category.id) },
    },
    include: { restaurant: true },
  });

  const mostOrdered = products.slice(0, PRODUCTS_PER_LIST);

  const productsByCategory = restaurant.categories
    .map((category) => ({
      category,
      items: products
        .filter((product) => product.categoryId === category.id)
        .slice(0, PRODUCTS_PER_LIST),
    }))
    .filter(({ items }) => items.length > 0);

  return (
    <div className="relative z-20 mb-5 mt-[-20px] rounded-t-3xl bg-white [&::-webkit-scrollbar]:hidden">
      <div className="flex flex-row items-center justify-between p-5">
        <div className="flex flex-row items-center gap-2">
          <div className="relative h-10 w-10">
            <Image
              src={restaurant.imageUrl}
              alt={restaurant.name}
              fill
              sizes="100%"
              quality={100}
              className="rounded-full object-cover shadow-sm"
            />
          </div>
          <span className="text-center text-2xl font-bold">
            {restaurant.name}
          </span>
        </div>

        <Badge
          variant={"outline"}
          data-testid="restaurant-rating"
          className="gap-2 bg-foreground text-white"
        >
          <StarIcon size={20} fill="#ffd900" strokeWidth={0} />
          {formatRating(rating)}
        </Badge>
      </div>

      <Card className="mx-5 flex flex-row items-center justify-around rounded-3xl border border-solid border-gray-200 py-5 shadow-md">
        <div className="flex-col">
          <div className="flex items-center gap-2">
            Entrega
            <BikeIcon size={16} className="text-primary" />
          </div>
          <div className="text-center font-bold">
            {Number(restaurant.deliveryFee) > 0 ? (
              <p>{formatPrice(Number(restaurant.deliveryFee))}</p>
            ) : (
              "Grátis"
            )}
          </div>
        </div>

        <div className="flex-col">
          <div className="flex items-center gap-2">
            Entrega
            <AlarmClockIcon size={16} className="text-primary" />
          </div>
          <div className="text-center font-bold">
            {restaurant.deliveryTimeMinutes} min
          </div>
        </div>
      </Card>

      <div className="flex w-full flex-row items-center justify-between gap-2 p-5">
        {restaurant.categories.map((category) => (
          <Badge
            variant={"outline"}
            key={category.id}
            className="flex w-full justify-center rounded-sm border-none bg-gray-200 p-1 text-muted-foreground"
          >
            {category.name}
          </Badge>
        ))}
      </div>

      {mostOrdered.length > 0 && (
        <div className="py-6">
          <h2 className="mx-5 pb-3 text-lg font-semibold">Mais Pedidos</h2>
          <HorizontalList product data={mostOrdered} />
        </div>
      )}

      {productsByCategory.map(({ category, items }) => (
        <div key={category.id} className="py-6">
          <h2 className="mx-5 pb-3 text-lg font-semibold">{category.name}</h2>
          <HorizontalList product data={items} />
        </div>
      ))}

      <CartBanner restaurantId={restaurant.id} />
    </div>
  );
};

export default RestaurantDetails;
