import { Metadata } from "next";
import ProductItem from "@/app/_components/product_item";
import ListPage from "@/app/_components/vertical_list";
import { getRecommendedProducts, ProductCard } from "@/app/_lib/product";

const renderItem = (product: ProductCard) => (
  <ProductItem
    key={product.id}
    product={product}
    className="min-w-full max-w-full"
  />
);

export const metadata: Metadata = { title: "Ofertas Recomendadas" };

export const revalidate = 300;

const RecommendedProducts = async () => {
  const products = await getRecommendedProducts();

  return (
    <ListPage
      title="Ofertas Recomendadas"
      data={products}
      renderItem={renderItem}
    />
  );
};

export default RecommendedProducts;
