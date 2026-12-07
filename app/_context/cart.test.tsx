import { useContext } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CartContext, CartProvider } from "@/app/_context/cart";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/cart";
import type { ProductsItemProps } from "@/app/_types/Product/ProductsItemProps.d";

const STORAGE_KEY = "fsw-ifood:cart:v1";

const product = (
  id: string,
  {
    restaurantId = "r1",
    price = "10",
    discountPercentage = 0,
    deliveryFee = "5",
  } = {},
) =>
  ({
    id,
    name: `Produto ${id}`,
    description: "",
    imageUrl: `https://utfs.io/f/${id}.png`,
    price,
    discountPercentage,
    restaurantId,
    categoryId: "c1",
    createdAt: new Date(),
    restaurant: { id: restaurantId, name: "Restaurante", deliveryFee },
  }) as unknown as ProductsItemProps;

const renderCart = () =>
  renderHook(() => useContext(CartContext), { wrapper: CartProvider });

const storedCart = () =>
  JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");

const quantities = (cart: ReturnType<typeof renderCart>) =>
  cart.result.current.products.map(({ id, quantity }) => [id, quantity]);

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("CartProvider", () => {
  it("E2: adds a product and sums the quantity when it is added again", () => {
    const cart = renderCart();

    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 1 },
      ]),
    );
    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 2 },
      ]),
    );

    expect(quantities(cart)).toEqual([["a", 3]]);
  });

  it("E2/C1: reordering adds every product of the order at once", () => {
    const cart = renderCart();

    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 1 },
        { product: product("b"), quantity: 2 },
        { product: product("c"), quantity: 3 },
      ]),
    );

    expect(quantities(cart)).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 3],
    ]);
  });

  it("E2/C1: emptyCart replaces the cart with all the new products", () => {
    const cart = renderCart();
    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("x", { restaurantId: "r2" }), quantity: 1 },
      ]),
    );

    act(() =>
      cart.result.current.addProductsToCart(
        [
          { product: product("a"), quantity: 1 },
          { product: product("b"), quantity: 2 },
        ],
        { emptyCart: true },
      ),
    );

    expect(quantities(cart)).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });

  it("E2/C1: two adds in the same event do not lose the first one", () => {
    const cart = renderCart();

    act(() => {
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 1 },
      ]);
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 1 },
      ]);
    });

    expect(quantities(cart)).toEqual([["a", 2]]);
  });

  it("E2: changes the quantity within the limits", () => {
    const cart = renderCart();
    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 2 },
      ]),
    );

    act(() => cart.result.current.changeProductQuantity("a", 5));
    expect(quantities(cart)).toEqual([["a", 5]]);

    act(() => cart.result.current.changeProductQuantity("a", 0));
    expect(quantities(cart)).toEqual([["a", 1]]);

    act(() => cart.result.current.changeProductQuantity("a", 1000));
    expect(quantities(cart)).toEqual([["a", MAX_ITEM_QUANTITY]]);
  });

  it("E2: removes one product and clears the cart", () => {
    const cart = renderCart();
    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 1 },
        { product: product("b"), quantity: 1 },
      ]),
    );

    act(() => cart.result.current.removeProductFromCart("a"));
    expect(quantities(cart)).toEqual([["b", 1]]);

    act(() => cart.result.current.clearCart());
    expect(cart.result.current.products).toEqual([]);
  });

  it("E2: orderInfo follows the products in the cart", () => {
    const cart = renderCart();

    act(() =>
      cart.result.current.addProductsToCart([
        {
          product: product("a", { price: "20", discountPercentage: 10 }),
          quantity: 2,
        },
      ]),
    );

    expect(cart.result.current.orderInfo).toEqual({
      subTotal: 40,
      discount: 4,
      delivery: 5,
      total: 41,
      quantity: 1,
    });
  });

  it("E2/C11: saves the cart in localStorage", () => {
    const cart = renderCart();

    act(() =>
      cart.result.current.addProductsToCart([
        { product: product("a"), quantity: 2 },
      ]),
    );

    expect(storedCart()).toEqual([
      expect.objectContaining({
        id: "a",
        quantity: 2,
        price: 10,
        deliveryFee: 5,
      }),
    ]);
  });

  it("E2/C11: restores the saved cart after mounting", () => {
    const first = renderCart();
    act(() =>
      first.result.current.addProductsToCart([
        { product: product("a"), quantity: 3 },
      ]),
    );
    first.unmount();

    const second = renderCart();

    expect(quantities(second)).toEqual([["a", 3]]);
  });

  it("E2/C11: ignores invalid saved data", () => {
    localStorage.setItem(STORAGE_KEY, '[{"id":"a","quantity":"muitos"}]');

    const cart = renderCart();

    expect(cart.result.current.products).toEqual([]);
    expect(storedCart()).toEqual([]);
  });

  it("E2/C11: follows changes made in another tab", () => {
    const other = renderCart();
    act(() =>
      other.result.current.addProductsToCart([
        { product: product("a"), quantity: 4 },
      ]),
    );
    const newValue = localStorage.getItem(STORAGE_KEY);
    other.unmount();
    localStorage.clear();
    const cart = renderCart();

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: STORAGE_KEY, newValue }),
      );
    });

    expect(quantities(cart)).toEqual([["a", 4]]);
  });
});
