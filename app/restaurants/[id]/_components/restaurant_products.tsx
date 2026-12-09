import { Category } from "@prisma/client";
import ProductList from "@/app/_components/product_list";
import { ProductCard } from "@/app/_lib/product";
import CartBanner from "./cart_banner";

const PRODUCTS_PER_LIST = 10;

interface RestaurantProductsProps {
  restaurantId: string;
  categories: Pick<Category, "id" | "name">[];
  products: (ProductCard & { categoryId: string })[];
}

const RestaurantProducts = ({
  restaurantId,
  categories,
  products,
}: RestaurantProductsProps) => {
  const mostOrdered = products.slice(0, PRODUCTS_PER_LIST);

  const productsByCategory = categories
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
          <ProductList products={mostOrdered} />
        </div>
      )}

      {productsByCategory.map(({ category, items }) => (
        <div key={category.id} className="py-6">
          <h2 className="mx-5 pb-3 text-lg font-semibold">{category.name}</h2>
          <ProductList products={items} />
        </div>
      ))}

      <CartBanner restaurantId={restaurantId} />
    </div>
  );
};

export default RestaurantProducts;
