import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProductItem from "@/app/_components/product_item";
import ListPage from "@/app/_components/vertical_list";
import { db } from "@/app/_lib/prisma";
import { ProductCard, productCardSelect } from "@/app/_lib/product";

interface CategoriesPageProps {
  params: {
    id: string;
  };
}

const renderItem = (product: ProductCard) => (
  <ProductItem
    key={product.id}
    product={product}
    className="min-w-full max-w-full"
  />
);

const getCategory = cache((id: string) =>
  db.category.findUnique({
    where: { id },
    select: { name: true, products: { select: productCardSelect } },
  }),
);

export const generateMetadata = async ({
  params: { id },
}: CategoriesPageProps): Promise<Metadata> => {
  const category = await getCategory(id);
  return category ? { title: category.name } : {};
};

const CategoriesPage = async ({ params: { id } }: CategoriesPageProps) => {
  const category = await getCategory(id);

  if (!category) return notFound();

  return (
    <ListPage
      title={category.name}
      data={category.products}
      renderItem={renderItem}
    />
  );
};

export default CategoriesPage;
