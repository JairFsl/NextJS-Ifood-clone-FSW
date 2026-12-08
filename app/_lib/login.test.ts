import { describe, expect, it } from "vitest";
import {
  getLoginErrorMessage,
  getSafeCallbackPath,
  LOGIN_ERROR_MESSAGES,
} from "@/app/_lib/login";

const ORIGIN = "http://localhost:3000";

describe("getLoginErrorMessage", () => {
  it("I1: explains each known NextAuth error", () => {
    expect(getLoginErrorMessage("Verification")).toContain("expirou");
    expect(getLoginErrorMessage("OAuthAccountNotLinked")).toBe(
      LOGIN_ERROR_MESSAGES.OAuthAccountNotLinked,
    );
  });

  it.each([undefined, "", "Unknown", "toString", ["Verification"]])(
    "I1: falls back to a generic message for %p",
    (code) => {
      expect(getLoginErrorMessage(code)).toBe(
        "Não foi possível entrar. Tente novamente.",
      );
    },
  );
});

describe("getSafeCallbackPath", () => {
  it("I1: keeps paths and full URLs of the app", () => {
    expect(getSafeCallbackPath("/orders", ORIGIN)).toBe("/orders");
    expect(getSafeCallbackPath(`${ORIGIN}/orders?x=1`, ORIGIN)).toBe(
      "/orders?x=1",
    );
  });

  it.each([
    "https://evil.example/orders",
    "//evil.example/orders",
    "javascript:alert(1)",
    undefined,
    "",
    ["/orders"],
  ])("I1: sends %p to the home page", (value) => {
    expect(getSafeCallbackPath(value, ORIGIN)).toBe("/");
  });
});
