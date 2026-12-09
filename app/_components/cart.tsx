"use client";

import { useContext, useState } from "react";
import { CartContext } from "../_context/cart";
import CartItem from "./cart_item";
import BottomButton from "./bottom_button";
import { formatPrice } from "../_lib/utils";
import { Card } from "./ui/card";
import { Dialog, DialogContent } from "./ui/dialog";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import { Sheet, SheetContent } from "./ui/sheet";
import { createOrder } from "../_actions/order";
import { signIn, useSession } from "next-auth/react";
import { CartProduct } from "../_types/Product/ProductsItemProps";

const ORDER_ERROR_MESSAGE =
  "Não foi possível finalizar o pedido. Tente novamente.";
const UNAVAILABLE_MESSAGE =
  "Alguns itens não estão mais disponíveis e saíram da sacola. Confira a sacola e finalize de novo.";

/** Identifies the cart's contents, so an error is shown only while the cart is the one it happened with. */
const cartKey = (products: CartProduct[]) =>
  products.map(({ id, quantity }) => `${id}:${quantity}`).join(",");

/** The app's single cart sheet; any component opens it with `setCartOpen(true)` from the cart context. */
const Cart = () => {
  const {
    products,
    orderInfo,
    clearCart,
    removeProductFromCart,
    isCartOpen,
    setCartOpen,
  } = useContext(CartContext);

  const { data } = useSession();

  const [openDialog, setOpenDialog] = useState<boolean>(false);
  const [isSubmitLoading, setIsSubmitLoading] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<{
    message: string;
    cartKey: string;
  } | null>(null);
  const errorMessage =
    orderError?.cartKey === cartKey(products) ? orderError.message : null;

  /** Places the order and only reports success after it is saved. */
  const handleFinishOrderClick = async () => {
    if (!data?.user) {
      signIn();
      return;
    }

    setIsSubmitLoading(true);
    setOrderError(null);

    try {
      const result = await createOrder(
        products.map(({ id, quantity }) => ({ productId: id, quantity })),
      );

      if (result.ok) {
        clearCart();
        setOpenDialog(true);
      } else if (result.error === "UNAUTHENTICATED") {
        signIn();
      } else if (result.error === "UNAVAILABLE_PRODUCTS") {
        result.productIds.forEach(removeProductFromCart);
        setOrderError({
          message: UNAVAILABLE_MESSAGE,
          cartKey: cartKey(
            products.filter(({ id }) => !result.productIds.includes(id)),
          ),
        });
      } else {
        setOrderError({
          message: ORDER_ERROR_MESSAGE,
          cartKey: cartKey(products),
        });
      }
    } catch {
      setOrderError({
        message: ORDER_ERROR_MESSAGE,
        cartKey: cartKey(products),
      });
    } finally {
      setIsSubmitLoading(false);
    }
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={setCartOpen}>
      <SheetContent className="sm:max-w-md">
        <h1 className="text-2xl font-semibold">Sacola</h1>
        <div className="mt-4 flex h-full flex-col justify-between -space-y-7">
          <div className="mb-6 h-full flex-auto overflow-y-scroll [&::-webkit-scrollbar]:hidden">
            {products.map((product) => (
              <CartItem cartProduct={product} key={product.id} />
            ))}
          </div>

          <div className="z-30 w-full pb-5">
            <Card className="px-5">
              <div className="flex flex-row justify-between border-b py-2">
                <span className="self-center text-center">Subtotal</span>
                <span>{formatPrice(orderInfo.subTotal)}</span>
              </div>

              <div className="flex flex-row justify-between border-b py-2">
                <span className="self-center text-center">Entrega</span>
                <span
                  className={
                    products.length > 0
                      ? orderInfo.delivery > 0
                        ? ""
                        : "self-center text-center text-sm text-primary"
                      : ""
                  }
                >
                  {products.length > 0
                    ? orderInfo.delivery > 0
                      ? formatPrice(orderInfo.delivery)
                      : "GRÁTIS"
                    : "R$ 0,00"}
                </span>
              </div>

              <div className="flex flex-row justify-between border-b py-2">
                <span className="self-center text-center">Descontos</span>
                <span>
                  {orderInfo.discount > 0
                    ? `- ${formatPrice(orderInfo.discount)}`
                    : formatPrice(orderInfo.discount)}
                </span>
              </div>

              <div className="flex flex-row justify-between py-2">
                <span className="self-center text-center font-bold">Total</span>
                <span className="font-bold">
                  {formatPrice(orderInfo.total)}
                </span>
              </div>
            </Card>

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 text-center text-sm text-destructive"
              >
                {errorMessage}
              </p>
            )}

            <div className="my-7 flex w-full">
              <BottomButton
                disabled={products.length === 0 || isSubmitLoading}
                text="Finalizar Pedido"
                onClick={handleFinishOrderClick}
              >
                {isSubmitLoading && (
                  <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                )}
              </BottomButton>
            </div>
          </div>
        </div>

        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogContent className="flex h-80 w-3/4 flex-col items-center justify-center rounded-2xl">
            <div className="flex flex-col items-center gap-3">
              <CheckCircle2Icon
                size={72}
                className="rounded-full bg-primary text-white"
              />

              <h2 className="mt-3 text-center text-xl font-bold">
                Pedido realizado com sucesso!
              </h2>
              <div className="w-full rounded-md">
                <BottomButton
                  className="text-md w-full bg-gray-300 font-semibold text-black hover:text-white"
                  text="Confirmar"
                  onClick={() => {
                    setCartOpen(false);
                    setOpenDialog(false);
                  }}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </SheetContent>
    </Sheet>
  );
};

export default Cart;
