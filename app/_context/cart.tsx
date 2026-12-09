"use client";

import { createContext, ReactNode, useEffect, useMemo, useState } from "react";
import {
  addToCart,
  CartProduct,
  CartProductSource,
  CartTotals,
  changeCartQuantity,
  getCartTotals,
  parseStoredCart,
  toCartProduct,
} from "@/app/_lib/cart";

const CART_STORAGE_KEY = "fsw-ifood:cart:v1";

export interface CartItemInput {
  product: CartProductSource;
  quantity: number;
}

interface AddToCartOptions {
  emptyCart?: boolean;
}

interface CartContextValue {
  products: CartProduct[];
  totals: CartTotals;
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
  totals: getCartTotals([]),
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
      totals: getCartTotals(products),
      isCartOpen,
      setCartOpen,
      ...actions,
    }),
    [products, isCartOpen, actions],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
