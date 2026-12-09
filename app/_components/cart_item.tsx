"use client";

import { useContext } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon, Trash2Icon } from "lucide-react";
import { CartContext } from "@/app/_context/cart";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/cart";
import { formatPrice } from "@/app/_lib/utils";
import { CartProduct } from "@/app/_types/Product/ProductsItemProps.d";
import { Button } from "./ui/button";

interface CartItemProps {
  cartProduct: CartProduct;
}

const CartItem = ({ cartProduct }: CartItemProps) => {
  const { changeProductQuantity, removeProductFromCart } =
    useContext(CartContext);
  const { id, quantity } = cartProduct;

  return (
    <div className="flex items-center justify-between">
      <div className="flex h-24 min-w-0 flex-1 items-center gap-4">
        <div className="relative aspect-square h-[77px] w-[77px] shrink-0 rounded-md">
          <Image
            src={cartProduct.imageUrl}
            alt={cartProduct.name}
            fill
            sizes="100%"
            quality={100}
            className="rounded-lg object-cover"
          />
        </div>

        <div className="flex min-w-0 flex-col py-1">
          <h2 className="truncate text-sm">{cartProduct.name}</h2>
          <div className="flex flex-wrap items-center gap-x-1">
            <span className="font-semibold">
              {formatPrice(cartProduct.price, cartProduct.discountPercentage)}
            </span>

            {cartProduct.discountPercentage > 0 && (
              <span className="text-end text-xs text-muted-foreground line-through">
                {formatPrice(cartProduct.price)}
              </span>
            )}
          </div>

          <div className="flex h-9 items-center gap-3 text-center">
            <Button
              variant={"outline"}
              size={"icon"}
              aria-label="Diminuir quantidade"
              className="h-8 w-8 border-gray-200 text-foreground"
              onClick={() => changeProductQuantity(id, quantity - 1)}
              disabled={quantity === 1}
            >
              <ChevronLeftIcon />
            </Button>
            <div className="w-4 text-center text-sm text-muted-foreground">
              {quantity}
            </div>

            <Button
              size={"icon"}
              aria-label="Aumentar quantidade"
              className="h-8 w-8"
              onClick={() => changeProductQuantity(id, quantity + 1)}
              disabled={quantity === MAX_ITEM_QUANTITY}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      </div>

      <Button
        variant={"outline"}
        size={"icon"}
        aria-label="Remover da sacola"
        className="h-8 w-8 shrink-0 border-gray-200 text-foreground"
        onClick={() => removeProductFromCart(id)}
      >
        <Trash2Icon size={18} />
      </Button>
    </div>
  );
};

export default CartItem;
