import { describe, expect, it } from "vitest";
import { cn, formatPrice } from "@/app/_lib/utils";

describe("formatPrice", () => {
  it("formats a price in BRL", () => {
    expect(formatPrice(27)).toBe("R$ 27,00");
  });

  it("applies the discount percentage", () => {
    expect(formatPrice(30, 10)).toBe("R$ 27,00");
  });

  it("ignores a zero or negative discount", () => {
    expect(formatPrice(30, 0)).toBe("R$ 30,00");
    expect(formatPrice(30, -5)).toBe("R$ 30,00");
  });
});

describe("cn", () => {
  it("lets later Tailwind classes win", () => {
    expect(cn("p-2 text-sm", "p-4")).toBe("text-sm p-4");
  });
});
