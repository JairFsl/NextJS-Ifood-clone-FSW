"use client";

import { ReactElement, useContext, useState } from "react";
import { Slot } from "@radix-ui/react-slot";
import { CartContext, CartItemInput } from "@/app/_context/cart";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

interface AddToCartButtonProps {
  items: CartItemInput[];
  children: ReactElement;
}

/** Adds items to the cart and opens it; asks first when the cart holds another restaurant. */
const AddToCartButton = ({ items, children }: AddToCartButtonProps) => {
  const { products, addProductsToCart, setCartOpen } = useContext(CartContext);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const addToCart = (emptyCart: boolean) => {
    addProductsToCart(items, { emptyCart });
    setCartOpen(true);
  };

  const handleClick = () => {
    const restaurantId = items[0]?.product.restaurantId;
    const hasOtherRestaurant = products.some(
      (cartProduct) => cartProduct.restaurantId !== restaurantId,
    );

    if (hasOtherRestaurant) setIsConfirmOpen(true);
    else addToCart(false);
  };

  return (
    <>
      <Slot onClick={handleClick}>{children}</Slot>

      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent className="flex h-80 w-[90%] flex-col items-center justify-center rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Esta ação removerá os itens atuais da sua sacola!
            </AlertDialogTitle>
            <AlertDialogDescription>
              Este item pertence a outro Restaurante. Deseja mesmo limpar sua
              sacola e adicionar este item?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-5 w-full">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => addToCart(true)}>
              Limpar e Adicionar Produto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AddToCartButton;
