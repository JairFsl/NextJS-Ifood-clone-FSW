"use client";

import { useContext } from "react";
import BottomButton from "@/app/_components/bottom_button";
import { CartContext } from "@/app/_context/cart";
import { formatPrice } from "@/app/_lib/utils";

interface CartBannerProps {
  restaurantId: string;
}

const CartBanner = ({ restaurantId }: CartBannerProps) => {
  const { products, totals, setCartOpen } = useContext(CartContext);

  const hasProductsFromRestaurant = products.some(
    (cartProduct) => cartProduct.restaurantId === restaurantId,
  );

  if (!hasProductsFromRestaurant) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-screen-xl bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="flex flex-col items-center">
          <span className="text-sm font-medium text-muted-foreground">
            Total sem entrega
          </span>
          <div>
            <span className="font-semibold">
              {formatPrice(totals.total - totals.deliveryFee)}{" "}
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              / {totals.itemCount} {totals.itemCount > 1 ? "itens" : "item"}
            </span>
          </div>
        </div>

        <div>
          <BottomButton text="Ver Sacola" onClick={() => setCartOpen(true)} />
        </div>
      </div>
    </div>
  );
};

export default CartBanner;
