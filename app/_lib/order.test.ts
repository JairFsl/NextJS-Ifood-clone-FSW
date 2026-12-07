import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { MAX_ITEM_QUANTITY } from "@/app/_lib/cart";
import {
  calculateOrderTotals,
  MAX_ORDER_ITEMS,
  parseOrderItems,
} from "@/app/_lib/order";

const decimal = (value: string | number) => new Prisma.Decimal(value);

describe("B1: parseOrderItems", () => {
  it("keeps valid items", () => {
    expect(parseOrderItems([{ productId: "a", quantity: 2 }])).toEqual([
      { productId: "a", quantity: 2 },
    ]);
  });

  it("drops any field other than productId and quantity", () => {
    const forged = [
      {
        productId: "a",
        quantity: 1,
        price: 0.01,
        userId: "x",
        status: "FINISHED",
      },
    ];

    expect(parseOrderItems(forged)).toEqual([{ productId: "a", quantity: 1 }]);
  });

  it.each([
    ["not an array", { productId: "a", quantity: 1 }],
    ["an empty list", []],
    ["the old full order payload", { totalPrice: 1, products: [] }],
    [
      "too many items",
      Array.from({ length: MAX_ORDER_ITEMS + 1 }, (_, i) => ({
        productId: `p${i}`,
        quantity: 1,
      })),
    ],
    ["a null item", [null]],
  ])("rejects %s", (_, input) => {
    expect(parseOrderItems(input)).toBeNull();
  });

  it("E3: accepts exactly the item limit", () => {
    const items = Array.from({ length: MAX_ORDER_ITEMS }, (_, i) => ({
      productId: `p${i}`,
      quantity: 1,
    }));

    expect(parseOrderItems(items)).toHaveLength(MAX_ORDER_ITEMS);
  });

  it.each([0, -1, 1.5, MAX_ITEM_QUANTITY + 1, "1", null])(
    "rejects quantity %p",
    (quantity) => {
      expect(parseOrderItems([{ productId: "a", quantity }])).toBeNull();
    },
  );

  it.each(["", 42, undefined])("rejects productId %p", (productId) => {
    expect(parseOrderItems([{ productId, quantity: 1 }])).toBeNull();
  });

  it("rejects the same product twice", () => {
    const items = [
      { productId: "a", quantity: 1 },
      { productId: "a", quantity: 2 },
    ];

    expect(parseOrderItems(items)).toBeNull();
  });
});

describe("B1: calculateOrderTotals", () => {
  it("adds delivery to the subtotal when there is no discount", () => {
    const totals = calculateOrderTotals(
      [{ price: decimal("20.00"), discountPercentage: 0, quantity: 1 }],
      decimal("5.00"),
    );

    expect(totals.subTotalPrice.toFixed(2)).toBe("20.00");
    expect(totals.totalDiscount.toFixed(2)).toBe("0.00");
    expect(totals.totalPrice.toFixed(2)).toBe("25.00");
  });

  it("applies quantity and discount per product", () => {
    const totals = calculateOrderTotals(
      [
        { price: decimal("30.00"), discountPercentage: 10, quantity: 2 },
        { price: decimal("12.00"), discountPercentage: 0, quantity: 1 },
      ],
      decimal("0"),
    );

    expect(totals.subTotalPrice.toFixed(2)).toBe("72.00");
    expect(totals.totalDiscount.toFixed(2)).toBe("6.00");
    expect(totals.totalPrice.toFixed(2)).toBe("66.00");
  });

  it("rounds the discount to cents", () => {
    const totals = calculateOrderTotals(
      [{ price: decimal("10.99"), discountPercentage: 7, quantity: 3 }],
      decimal("4.50"),
    );

    expect(totals.totalDiscount.toFixed(2)).toBe("2.31");
    expect(totals.totalPrice.toFixed(2)).toBe("35.16");
  });
});
