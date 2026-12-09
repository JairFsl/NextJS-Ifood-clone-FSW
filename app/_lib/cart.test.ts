import { describe, expect, it } from "vitest";
import {
  addToCart,
  CartProduct,
  CartProductSource,
  changeCartQuantity,
  getCartTotals,
  MAX_ITEM_QUANTITY,
  parseStoredCart,
  toCartProduct,
} from "@/app/_lib/cart";

const cartProduct = (
  id: string,
  quantity = 1,
  restaurantId = "restaurant-a",
): CartProduct => ({
  id,
  name: `Product ${id}`,
  imageUrl: `https://utfs.io/f/${id}.png`,
  price: 10,
  discountPercentage: 0,
  restaurantId,
  deliveryFee: 5,
  quantity,
});

describe("toCartProduct", () => {
  it("C11: keeps only the fields the cart shows, with numbers instead of decimals", () => {
    const product = {
      id: "p1",
      name: "Cheese Burguer",
      description: "Long text the cart does not need",
      imageUrl: "https://utfs.io/f/p1.png",
      price: "27.90",
      discountPercentage: 10,
      restaurantId: "r1",
      categoryId: "c1",
      createdAt: new Date(),
      restaurant: { id: "r1", name: "The Burguer King", deliveryFee: "4.5" },
    } as unknown as CartProductSource;

    expect(toCartProduct(product, 2)).toEqual({
      id: "p1",
      name: "Cheese Burguer",
      imageUrl: "https://utfs.io/f/p1.png",
      price: 27.9,
      discountPercentage: 10,
      restaurantId: "r1",
      deliveryFee: 4.5,
      quantity: 2,
    });
  });
});

describe("addToCart", () => {
  it("C1: adds several products in one update (reorder keeps every product)", () => {
    const cart = addToCart([], [cartProduct("a", 1), cartProduct("b", 2)]);

    expect(cart.map(({ id, quantity }) => [id, quantity])).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });

  it("C1: sums the quantity of a product already in the cart", () => {
    const cart = addToCart([cartProduct("a", 1)], [cartProduct("a", 3)]);

    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(4);
  });

  it("C1: emptyCart replaces the cart with all the new products", () => {
    const cart = addToCart(
      [cartProduct("a", 1, "restaurant-a")],
      [
        cartProduct("b", 1, "restaurant-b"),
        cartProduct("c", 2, "restaurant-b"),
      ],
      true,
    );

    expect(cart.map(({ id }) => id)).toEqual(["b", "c"]);
  });

  it("C1: a product from another restaurant starts a new cart", () => {
    const cart = addToCart(
      [cartProduct("a", 1, "restaurant-a")],
      [cartProduct("b", 1, "restaurant-b")],
    );

    expect(cart.map(({ id }) => id)).toEqual(["b"]);
  });

  it("C1: caps the quantity at the order limit", () => {
    const cart = addToCart(
      [cartProduct("a", MAX_ITEM_QUANTITY)],
      [cartProduct("a", 5)],
    );

    expect(cart[0].quantity).toBe(MAX_ITEM_QUANTITY);
  });

  it("C1: does not change the cart it receives", () => {
    const cart = [cartProduct("a", 1)];
    addToCart(cart, [cartProduct("a", 1)]);

    expect(cart[0].quantity).toBe(1);
  });
});

describe("changeCartQuantity", () => {
  it("C1: sets the quantity within 1 and the order limit", () => {
    const cart = [cartProduct("a", 2), cartProduct("b", 2)];

    expect(changeCartQuantity(cart, "a", 5)[0].quantity).toBe(5);
    expect(changeCartQuantity(cart, "a", 0)[0].quantity).toBe(1);
    expect(changeCartQuantity(cart, "a", 500)[0].quantity).toBe(
      MAX_ITEM_QUANTITY,
    );
    expect(changeCartQuantity(cart, "a", 5)[1].quantity).toBe(2);
  });
});

describe("parseStoredCart", () => {
  it("C11: reads back a saved cart", () => {
    const cart = [cartProduct("a", 2), cartProduct("b", 1)];

    expect(parseStoredCart(JSON.stringify(cart))).toEqual(cart);
  });

  it("C11: drops fields the cart does not use", () => {
    const stored = [{ ...cartProduct("a"), description: "extra" }];

    expect(parseStoredCart(JSON.stringify(stored))).toEqual([cartProduct("a")]);
  });

  it.each([
    ["nothing saved", null],
    ["invalid JSON", "{not json"],
    ["not a list", JSON.stringify({ id: "a" })],
    [
      "old format with a nested restaurant",
      JSON.stringify([
        {
          ...cartProduct("a"),
          deliveryFee: undefined,
          restaurant: { deliveryFee: "5" },
        },
      ]),
    ],
    ["price as text", JSON.stringify([{ ...cartProduct("a"), price: "10" }])],
    ["quantity 0", JSON.stringify([cartProduct("a", 0)])],
    ["fractional quantity", JSON.stringify([cartProduct("a", 1.5)])],
    [
      "quantity over the limit",
      JSON.stringify([cartProduct("a", MAX_ITEM_QUANTITY + 1)]),
    ],
    [
      "several restaurants",
      JSON.stringify([cartProduct("a", 1, "r1"), cartProduct("b", 1, "r2")]),
    ],
    ["repeated product", JSON.stringify([cartProduct("a"), cartProduct("a")])],
  ])("C11: gives an empty cart for %s", (_, raw) => {
    expect(parseStoredCart(raw)).toEqual([]);
  });
});

const pricedProduct = (
  price: number,
  quantity: number,
  discountPercentage = 0,
  deliveryFee = 5,
): CartProduct => ({
  ...cartProduct(`${price}-${quantity}`, quantity),
  price,
  discountPercentage,
  deliveryFee,
});

describe("getCartTotals", () => {
  it("E2: an empty cart costs nothing, not even delivery", () => {
    expect(getCartTotals([])).toEqual({
      subtotal: 0,
      discount: 0,
      deliveryFee: 0,
      total: 0,
      itemCount: 0,
    });
  });

  it("E2: multiplies prices by quantity and applies each discount", () => {
    const totals = getCartTotals([
      pricedProduct(20, 2, 10),
      pricedProduct(15, 1),
    ]);

    expect(totals.subtotal).toBe(55);
    expect(totals.discount).toBe(4);
    expect(totals.deliveryFee).toBe(5);
    expect(totals.total).toBe(56);
    expect(totals.itemCount).toBe(2);
  });

  it("E2: free delivery adds nothing to the total", () => {
    expect(getCartTotals([pricedProduct(30, 1, 0, 0)]).total).toBe(30);
  });
});
