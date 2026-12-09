import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProductList from "@/app/_components/product_list";
import { cartProductSourceSelect } from "@/app/_lib/cart";
import { db } from "@/app/_lib/prisma";
import { productCardSelect } from "@/app/_lib/product";
import { serialize } from "@/app/_lib/serialize";
import ProductDetails from "./_components/product_details";
import ProductImage from "./_components/product_image";

const DRINKS_CATEGORY = "Sucos";
const SUGGESTIONS_LIMIT = 10;

interface ProductPageProps {
  params: {
    id: string;
  };
}

const getProduct = cache((id: string) =>
  db.product.findUnique({
    where: { id },
    select: {
      ...cartProductSourceSelect,
      description: true,
      category: { select: { name: true } },
      restaurant: {
        select: {
          name: true,
          imageUrl: true,
          deliveryFee: true,
          deliveryTimeMinutes: true,
        },
      },
    },
  }),
);

export const generateMetadata = async ({
  params: { id },
}: ProductPageProps): Promise<Metadata> => {
  const product = await getProduct(id);
  if (!product) return {};

  return {
    title: `${product.name} - ${product.restaurant.name}`,
    openGraph: { images: [product.imageUrl] },
  };
};

const ProductPage = async ({ params: { id } }: ProductPageProps) => {
  const product = await getProduct(id);

  if (!product) return notFound();

  const isDrink = product.category.name === DRINKS_CATEGORY;
  const suggestions = await db.product.findMany({
    take: SUGGESTIONS_LIMIT,
    where: {
      restaurantId: product.restaurantId,
      id: { not: id },
      category: isDrink ? undefined : { name: DRINKS_CATEGORY },
    },
    select: productCardSelect,
  });

  return (
    <div className="pb-20">
      <div className="md:grid md:grid-cols-2 md:gap-6 md:px-5 md:pt-6">
        <ProductImage product={product} />
        <ProductDetails product={serialize(product)} />
      </div>

      {suggestions.length > 0 && (
        <div className="py-6">
          <h2 className="px-5 pb-3 text-lg font-semibold">
            {isDrink ? `Mais de ${product.restaurant.name}` : DRINKS_CATEGORY}
          </h2>
          <ProductList products={suggestions} />
        </div>
      )}
    </div>
  );
};

export default ProductPage;
