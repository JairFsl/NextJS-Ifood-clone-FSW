"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/app/_components/ui/alert-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/app/_components/ui/avatar";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent } from "@/app/_components/ui/card";
import { CartContext } from "@/app/_context/cart";
import { cn, formatPrice } from "@/app/_lib/utils";
import { IOrderItem } from "@/app/_types/Order/OrderItem";
import { ChevronRightIcon } from "lucide-react";
import { useContext, useState } from "react";
import Cart from "@/app/_components/cart";
import Link from "next/link";
import ReviewDialog from "./review_dialog";

const OrderItem = ({ order, review }: IOrderItem) => {
  const { addProductsToCart, products } = useContext(CartContext);

  const [openCart, setOpenCart] = useState<boolean>(false);
  const [openAlertDialog, setOpenAlertDialog] = useState<boolean>(false);

  const statusInfo = () => {
    switch (order.status) {
      case "CONFIRMED":
        return {
          text: "Confirmado",
          textColor: "text-white",
          statusColor: "bg-[#4CAF50]",
        };
      case "CANCELED":
        return {
          text: "Cancelado",
          textColor: "text-white",
          statusColor: "bg-[#F44336]",
        };
      case "PREPARING":
        return {
          text: "Preparando",
          textColor: "text-white",
          statusColor: "bg-[#FFEB3B]",
        };
      case "DELIVERING":
        return {
          text: "Em transporte",
          textColor: "text-white",
          statusColor: "bg-[#2196F3]",
        };
      case "FINISHED":
        return {
          text: "Finalizado",
          textColor: "text-white",
          statusColor: "bg-[#9E9E9E]",
        };
      default:
        return {
          text: "Finalizado",
          textColor: "text-white",
          statusColor: "bg-[#EEEEEE]",
        };
    }
  };

  const addToCart = ({ emptyCart }: { emptyCart?: boolean }) => {
    addProductsToCart(
      order.products.map(({ product, quantity }) => ({ product, quantity })),
      { emptyCart },
    );
    setOpenCart(true);
  };

  const handleAddToCart = () => {
    const hasItemFromDifferentRestaurant = products.some(
      (cartProduct) =>
        cartProduct.restaurantId !== order.products[0].product.restaurantId,
    );

    if (hasItemFromDifferentRestaurant) return setOpenAlertDialog(true);

    addToCart({
      emptyCart: false,
    });
  };

  return (
    <>
      <Card>
        <CardContent className="p-5">
          <div
            className={cn(
              "mb-1 w-32 rounded-full px-1 text-center",
              statusInfo().statusColor,
            )}
          >
            <span
              className={cn("text-sm font-semibold", statusInfo().textColor)}
            >
              {statusInfo().text}
            </span>
          </div>

          <Link
            href={`/restaurants/${order.restaurantId}`}
            className="flex h-10 flex-row items-center justify-between"
          >
            <div className="flex flex-row items-center justify-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarImage src={order.restaurant.imageUrl} />
                <AvatarFallback>
                  <div className="h-6 w-6 animate-pulse rounded-full bg-gray-500"></div>
                </AvatarFallback>
              </Avatar>
              <span className="font-semibold">{order.restaurant.name}</span>
            </div>
            <ChevronRightIcon />
          </Link>

          <div className="my-3 border border-solid"></div>

          <div className="flex flex-col items-center justify-center">
            {order.products.map((product) => (
              <div
                key={product.id}
                className="flex w-full flex-row items-center gap-2"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted-foreground text-white">
                  {product.quantity}
                </div>
                <span className="font-semibold text-muted-foreground">
                  {product.product.name}
                </span>
              </div>
            ))}
          </div>

          <div className="my-3 border border-solid"></div>

          <div className="flex flex-row items-center justify-between">
            <span className="font-semibold">
              {formatPrice(Number(order.totalPrice))}
            </span>
            <Button variant={"ghost"} onClick={handleAddToCart}>
              <span className="font-semibold text-primary">
                Adicionar à Sacola
              </span>
            </Button>
          </div>

          {order.status === "FINISHED" && (
            <div className="mt-2 flex justify-end border-t pt-2">
              <ReviewDialog
                restaurantId={order.restaurantId}
                restaurantName={order.restaurant.name}
                review={review}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Cart isOpen={openCart} setOpen={setOpenCart} />

      <AlertDialog open={openAlertDialog} onOpenChange={setOpenAlertDialog}>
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
            <AlertDialogAction onClick={() => addToCart({ emptyCart: true })}>
              Limpar e Adicionar Produto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default OrderItem;
