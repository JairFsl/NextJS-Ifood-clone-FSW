import { ProductCard } from "@/app/_lib/product";
import HorizontalList from "./horizontal_list";
import ProductItem from "./product_item";

interface ProductListProps {
  products: ProductCard[];
}

const ProductList = ({ products }: ProductListProps) => (
  <HorizontalList>
    {products.map((product) => (
      <ProductItem key={product.id} product={product} />
    ))}
  </HorizontalList>
);

export default ProductList;
