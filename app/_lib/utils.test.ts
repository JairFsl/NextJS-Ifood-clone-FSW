import { describe, expect, it } from "vitest";
import {
  cn,
  escapeLikePattern,
  formatPrice,
  getInitials,
  getOrderInfo,
} from "@/app/_lib/utils";
import type { CartProduct } from "@/app/_types/Product/ProductsItemProps.d";

describe("formatPrice", () => {
  it("formats a price in BRL", () => {
    expect(formatPrice(27)).toBe("R$ 27,00");
  });

  it("applies the discount percentage", () => {
    expect(formatPrice(30, 10)).toBe("R$ 27,00");
  });

  it("E2/C3: shows cents of a fractional value", () => {
    expect(formatPrice(4.5)).toBe("R$\u00a04,50");
  });

  it("ignores a zero or negative discount", () => {
    expect(formatPrice(30, 0)).toBe("R$ 30,00");
    expect(formatPrice(30, -5)).toBe("R$ 30,00");
  });
});

describe("getInitials", () => {
  it("C6: uses the first and last names", () => {
    expect(getInitials("Maria da Silva")).toBe("MS");
    expect(getInitials("ana souza")).toBe("AS");
  });

  it("C6: works with a single name", () => {
    expect(getInitials("Maria")).toBe("M");
  });

  it("C6: ignores extra spaces", () => {
    expect(getInitials("  Maria   Silva  ")).toBe("MS");
  });

  it("C6: gives an empty string without a name", () => {
    expect(getInitials("")).toBe("");
    expect(getInitials("   ")).toBe("");
    expect(getInitials(null)).toBe("");
    expect(getInitials(undefined)).toBe("");
  });
});

describe("escapeLikePattern", () => {
  it("H2: escapes the LIKE wildcards and the escape character", () => {
    expect(escapeLikePattern("100%")).toBe("100\\%");
    expect(escapeLikePattern("a_b")).toBe("a\\_b");
    expect(escapeLikePattern("c:\\x")).toBe("c:\\\\x");
  });

  it("H2: keeps ordinary text as it is", () => {
    expect(escapeLikePattern("Pizza Hut")).toBe("Pizza Hut");
  });
});

describe("cn", () => {
  it("lets later Tailwind classes win", () => {
    expect(cn("p-2 text-sm", "p-4")).toBe("text-sm p-4");
  });
});

const cartProduct = (
  price: number,
  quantity: number,
  discountPercentage = 0,
  deliveryFee = 5,
): CartProduct => ({
  id: `${price}-${quantity}`,
  name: "Produto",
  imageUrl: "https://utfs.io/f/p.png",
  price,
  discountPercentage,
  restaurantId: "r1",
  deliveryFee,
  quantity,
});

describe("getOrderInfo", () => {
  it("E2: an empty cart costs nothing, not even delivery", () => {
    expect(getOrderInfo([])).toEqual({
      subTotal: 0,
      discount: 0,
      delivery: 0,
      total: 0,
      quantity: 0,
    });
  });

  it("E2: multiplies prices by quantity and applies each discount", () => {
    const info = getOrderInfo([cartProduct(20, 2, 10), cartProduct(15, 1)]);

    expect(info.subTotal).toBe(55);
    expect(info.discount).toBe(4);
    expect(info.delivery).toBe(5);
    expect(info.total).toBe(56);
    expect(info.quantity).toBe(2);
  });

  it("E2: free delivery adds nothing to the total", () => {
    expect(getOrderInfo([cartProduct(30, 1, 0, 0)]).total).toBe(30);
  });
});
