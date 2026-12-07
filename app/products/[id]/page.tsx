import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import HorizontalList from "@/app/_components/horizontal_list";
import { db } from "@/app/_lib/prisma";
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
    include: { restaurant: true, category: true },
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
    include: { restaurant: true },
  });

  const serializedProduct = serialize(product);

  return (
    <div className="pb-20">
      <div className="md:grid md:grid-cols-2 md:gap-6 md:px-5 md:pt-6">
        <ProductImage product={serializedProduct} />
        <ProductDetails product={serializedProduct} />
      </div>

      {suggestions.length > 0 && (
        <div className="py-6">
          <h2 className="px-5 pb-3 text-lg font-semibold">
            {isDrink ? `Mais de ${product.restaurant.name}` : DRINKS_CATEGORY}
          </h2>
          <HorizontalList product data={suggestions} />
        </div>
      )}
    </div>
  );
};

export default ProductPage;
