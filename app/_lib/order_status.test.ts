import { describe, expect, it } from "vitest";
import { isOrderStatus, ORDER_STATUSES } from "@/app/_lib/order_status";

describe("isOrderStatus", () => {
  it("G6: accepts every order status", () => {
    for (const status of Object.keys(ORDER_STATUSES)) {
      expect(isOrderStatus(status)).toBe(true);
    }
  });

  it.each(["finished", "DONE", "", "toString", null, 3])(
    "G6: rejects %p",
    (value) => {
      expect(isOrderStatus(value)).toBe(false);
    },
  );
});
