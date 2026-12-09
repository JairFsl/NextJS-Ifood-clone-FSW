"use client";

import { useState } from "react";
import { Restaurant } from "@prisma/client";
import { ArrowDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/app/_components/add_to_cart_button";
import BottomButton from "@/app/_components/bottom_button";
import DeliveryInfo from "@/app/_components/delivery_info";
import { Button } from "@/app/_components/ui/button";
import { CartProductSource, MAX_ITEM_QUANTITY } from "@/app/_lib/cart";
import { formatPrice } from "@/app/_lib/utils";

interface ProductDetailsProps {
  product: CartProductSource & {
    description: string;
    restaurant: Pick<
      Restaurant,
      "name" | "imageUrl" | "deliveryFee" | "deliveryTimeMinutes"
    >;
  };
}

const ProductDetails = ({ product }: ProductDetailsProps) => {
  const [quantity, setQuantity] = useState(1);

  const changeQuantity = (amount: number) =>
    setQuantity((current) =>
      Math.min(Math.max(current + amount, 1), MAX_ITEM_QUANTITY),
    );

  return (
    <>
      <div className="relative z-20 mt-[-20px] rounded-t-3xl bg-white md:mt-0 md:rounded-none">
        <Button
          asChild
          variant={"link"}
          className="gap-2 p-5 text-sm font-normal text-black"
        >
          <Link href={`/restaurants/${product.restaurantId}`}>
            <div className="relative h-6 w-6">
              <Image
                src={product.restaurant.imageUrl}
                alt={product.restaurant.name}
                fill
                sizes="24px"
                className="rounded-full object-cover shadow-sm"
              />
            </div>
            <span>{product.restaurant.name}</span>
          </Link>
        </Button>

        <div className="px-5 pb-3 text-2xl font-bold">{product.name}</div>

        <div className="flex flex-row items-center justify-between px-5">
          <div className="flex flex-col">
            <div className="flex flex-row items-center gap-4 text-2xl font-bold">
              {formatPrice(Number(product.price), product.discountPercentage)}
              {product.discountPercentage > 0 && (
                <div className="flex items-center gap-0.5 rounded-full bg-primary px-2 text-sm text-white">
                  <ArrowDownIcon size={14} />
                  {product.discountPercentage}%
                </div>
              )}
            </div>
            {product.discountPercentage > 0 && (
              <span className="text-sm text-muted-foreground">
                De: {formatPrice(Number(product.price))}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-center">
            <Button
              variant={"outline"}
              size={"icon"}
              aria-label="Diminuir quantidade"
              className="border-gray-200 text-foreground"
              onClick={() => changeQuantity(-1)}
              disabled={quantity === 1}
            >
              <ChevronLeftIcon size={16} />
            </Button>
            <div className="w-4 text-center text-sm text-muted-foreground">
              {quantity}
            </div>

            <Button
              size={"icon"}
              aria-label="Aumentar quantidade"
              onClick={() => changeQuantity(1)}
              disabled={quantity === MAX_ITEM_QUANTITY}
            >
              <ChevronRightIcon size={16} />
            </Button>
          </div>
        </div>

        <DeliveryInfo
          deliveryFee={Number(product.restaurant.deliveryFee)}
          deliveryTimeMinutes={product.restaurant.deliveryTimeMinutes}
          className="my-7 rounded-md px-5 py-7"
        />

        <div className="px-5 py-2">
          <h2 className="pb-2 text-lg font-semibold">Sobre</h2>
          <p className="text-muted-foreground">{product.description}</p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-screen-xl rotate-180 transform rounded-b-3xl bg-white p-5 shadow-md">
        <div className="rotate-180">
          <AddToCartButton items={[{ product, quantity }]}>
            <BottomButton text="Adicionar ao carrinho" />
          </AddToCartButton>
        </div>
      </div>
    </>
  );
};

export default ProductDetails;
