"use client";

import { createContext, ReactNode, useEffect, useMemo, useState } from "react";
import {
  addToCart,
  changeCartQuantity,
  parseStoredCart,
  toCartProduct,
} from "@/app/_lib/cart";
import { getOrderInfo } from "@/app/_lib/utils";
import {
  CartProduct,
  ProductsItemProps,
} from "@/app/_types/Product/ProductsItemProps.d";

const CART_STORAGE_KEY = "fsw-ifood:cart:v1";

interface CartItemInput {
  product: ProductsItemProps;
  quantity: number;
}

interface AddToCartOptions {
  emptyCart?: boolean;
}

interface CartContextValue {
  products: CartProduct[];
  orderInfo: ReturnType<typeof getOrderInfo>;
  addProductsToCart: (
    items: CartItemInput[],
    options?: AddToCartOptions,
  ) => void;
  changeProductQuantity: (productId: string, quantity: number) => void;
  removeProductFromCart: (productId: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

export const CartContext = createContext<CartContextValue>({
  products: [],
  orderInfo: getOrderInfo([]),
  addProductsToCart: () => {},
  changeProductQuantity: () => {},
  removeProductFromCart: () => {},
  clearCart: () => {},
  isCartOpen: false,
  setCartOpen: () => {},
});

const readStoredCart = () => {
  try {
    return parseStoredCart(localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
};

const writeStoredCart = (products: CartProduct[]) => {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(products));
  } catch {}
};

/** Holds the cart, kept in localStorage so it survives reloads and the sign-in redirect, and whether the cart sheet is open. */
export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<CartProduct[]>([]);
  const [isRestored, setIsRestored] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    setProducts(readStoredCart());
    setIsRestored(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setProducts(parseStoredCart(event.newValue));
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (isRestored) writeStoredCart(products);
  }, [products, isRestored]);

  const actions = useMemo(
    () => ({
      addProductsToCart: (
        items: CartItemInput[],
        { emptyCart = false }: AddToCartOptions = {},
      ) => {
        const newProducts = items.map(({ product, quantity }) =>
          toCartProduct(product, quantity),
        );
        setProducts((prev) => addToCart(prev, newProducts, emptyCart));
      },
      changeProductQuantity: (productId: string, quantity: number) =>
        setProducts((prev) => changeCartQuantity(prev, productId, quantity)),
      removeProductFromCart: (productId: string) =>
        setProducts((prev) => prev.filter(({ id }) => id !== productId)),
      clearCart: () => setProducts([]),
    }),
    [],
  );

  const value = useMemo(
    () => ({
      products,
      orderInfo: getOrderInfo(products),
      isCartOpen,
      setCartOpen,
      ...actions,
    }),
    [products, isCartOpen, actions],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
