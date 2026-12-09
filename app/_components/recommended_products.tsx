import { getRecommendedProducts } from "@/app/_lib/product";
import ProductList from "./product_list";

const PREVIEW_LIMIT = 10;

const RecommendedProducts = async () => {
  const products = await getRecommendedProducts(PREVIEW_LIMIT);
  return <ProductList products={products} />;
};

export default RecommendedProducts;
