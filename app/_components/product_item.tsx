import Image from "next/image";
import Link from "next/link";
import { ArrowDownIcon } from "lucide-react";
import { cn, formatPrice } from "@/app/_lib/utils";
import { ProductsItemProps } from "@/app/_types/Product/ProductsItemProps.d";

interface ProductItemProps {
  product: ProductsItemProps;
  showRestaurant?: boolean;
  className?: string;
}

const ProductItem = ({
  product,
  showRestaurant = true,
  className,
}: ProductItemProps) => {
  return (
    <Link
      className={cn("w-[180px] min-w-[180px]", className)}
      href={`/products/${product.id}`}
    >
      <div className="w-full space-y-2 rounded-lg p-1 hover:bg-slate-200">
        <div className="relative aspect-square h-[150px] w-full">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            quality={100}
            sizes="100%"
            className="rounded-lg object-cover shadow-sm"
          />

          {product.discountPercentage > 0 && (
            <div className="absolute left-2 top-2 flex items-center gap-0.5 rounded-xl bg-primary px-2 text-white">
              <ArrowDownIcon size={14} />
              {product.discountPercentage}%
            </div>
          )}
        </div>

        <div>
          <h2 className="truncate text-sm">{product.name}</h2>
          <div className="flex items-center gap-2">
            <span className="font-semibold">
              {formatPrice(Number(product.price), product.discountPercentage)}
            </span>

            {product.discountPercentage > 0 && (
              <span className="text-xs text-muted-foreground line-through">
                {formatPrice(Number(product.price))}
              </span>
            )}
          </div>

          {showRestaurant && (
            <span className="block text-xs text-muted-foreground">
              {product.restaurant.name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductItem;
