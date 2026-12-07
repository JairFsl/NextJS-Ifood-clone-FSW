import { Suspense } from "react";
import ProductItem from "./product_item";
import RestaurantItem from "./restaurant_item";
import { RestaurantItemProps } from "../_types/Restaurant/RestaurantItemProps.d";
import { ProductsItemProps } from "../_types/Product/ProductsItemProps.d";
import { db } from "../_lib/prisma";
import { getRestaurantCards, RestaurantCard } from "../_lib/restaurant";

interface ListProps {
  restaurant?: boolean;
  product?: boolean;
  data?: ProductsItemProps[] | RestaurantItemProps[];
}

const renderProduct = (product: ProductsItemProps) => {
  return (
    <ProductItem
      product={JSON.parse(JSON.stringify(product))}
      key={product.id}
    />
  );
};

const renderRestaurant = ({
  restaurant,
  isFavorite,
  rating,
}: RestaurantCard) => (
  <RestaurantItem
    key={restaurant.id}
    restaurant={restaurant}
    isFavorite={isFavorite}
    rating={rating}
  />
);

const HorizontalList = async ({
  restaurant = false,
  product = !restaurant,
  data = [],
}: ListProps): Promise<JSX.Element> => {
  const getList = async () => {
    if (data.length > 0) return data;
    else {
      if (product) {
        return await db.product.findMany({
          where: {
            discountPercentage: {
              gt: 0,
            },
          },
          take: 10,
          include: {
            restaurant: true,
          },
        });
      } else if (restaurant) {
        return await db.restaurant.findMany({
          take: 10,
          where: {
            deliveryFee: {
              lte: 5,
            },
          },

          include: {
            categories: true,
          },
        });
      } else {
        return [];
      }
    }
  };

  const itemList = await getList();
  const items = product
    ? (itemList as ProductsItemProps[]).map(renderProduct)
    : (await getRestaurantCards(itemList as RestaurantItemProps[])).map(
        renderRestaurant,
      );

  return (
    <div className="flex gap-4 overflow-x-scroll px-5 [&::-webkit-scrollbar]:hidden">
      {items}
    </div>
  );
};

export default HorizontalList;
