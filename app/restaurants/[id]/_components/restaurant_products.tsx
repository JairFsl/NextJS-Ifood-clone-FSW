import HorizontalList from "@/app/_components/horizontal_list";
import { db } from "@/app/_lib/prisma";
import { RestaurantItemProps } from "@/app/_types/Restaurant/RestaurantItemProps.d";
import CartBanner from "./cart_banner";

const PRODUCTS_PER_LIST = 10;

interface RestaurantProductsProps {
  restaurant: RestaurantItemProps;
}

/** "Mais Pedidos" plus one list per category, from a single products query. */
const RestaurantProducts = async ({ restaurant }: RestaurantProductsProps) => {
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
    <div className="mb-5 pb-24">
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

export default RestaurantProducts;
