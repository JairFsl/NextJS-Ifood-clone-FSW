import ProductItem from "@/app/_components/product_item";
import ListPage from "@/app/_components/vertical_list";
import { db } from "@/app/_lib/prisma";
import { ProductsItemProps } from "@/app/_types/Product/ProductsItemProps.d";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { cache } from "react";

interface CategoriesPageProps {
  params: {
    id: string;
  };
}

const renderItem = (product: ProductsItemProps) => {
  return (
    <ProductItem
      key={product.id}
      product={product}
      className="min-w-full max-w-full"
    />
  );
};

const getCategory = cache((id: string) =>
  db.category.findUnique({
    where: { id },
    include: {
      Product: { distinct: ["id"], include: { restaurant: true } },
    },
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
      data={category.Product}
      renderItem={renderItem}
    />
  );
};

export default CategoriesPage;
