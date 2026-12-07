import { Metadata } from "next";
import { db } from "@/app/_lib/prisma";
import ListPage from "@/app/_components/vertical_list";
import ProductItem from "@/app/_components/product_item";
import { ProductsItemProps } from "@/app/_types/Product/ProductsItemProps.d";

const renderItem = (product: ProductsItemProps) => (
  <ProductItem
    key={product.id}
    product={product}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Ofertas Recomendadas" };

export const revalidate = 300;

const RecommendedProducts = async () => {
  const products = await db.product.findMany({
    where: {
      discountPercentage: {
        gt: 0,
      },
    },
    include: {
      restaurant: {
        include: {
          categories: true,
        },
      },
    },
  });

  return (
    <ListPage
      title="Ofertas Recomendadas"
      data={products}
      renderItem={renderItem}
    />
  );
};

export default RecommendedProducts;
