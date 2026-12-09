import { Product } from "@prisma/client";
import Image from "next/image";
import BackButton from "@/app/_components/back_button";

interface ProductImageProps {
  product: Pick<Product, "imageUrl" | "name">;
}

const ProductImage = ({ product }: ProductImageProps) => {
  return (
    <div className="relative h-[360px] w-full md:overflow-hidden md:rounded-2xl">
      <Image
        src={product.imageUrl}
        alt={product.name}
        fill
        sizes="(min-width: 1280px) 640px, (min-width: 768px) 50vw, 100vw"
        priority
        className="object-cover"
      />

      <BackButton className="absolute left-4 top-4" />
    </div>
  );
};

export default ProductImage;
