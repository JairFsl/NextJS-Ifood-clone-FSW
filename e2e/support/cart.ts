import { Page } from "@playwright/test";

export const CART_STORAGE_KEY = "fsw-ifood:cart:v1";

interface StoredCartItem {
  id: string;
  quantity: number;
}

/** Reads the cart the app saved in the page's localStorage. */
export async function readStoredCart(page: Page): Promise<StoredCartItem[]> {
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    CART_STORAGE_KEY,
  );
  return raw ? JSON.parse(raw) : [];
}

export const cartSheet = (page: Page) =>
  page.getByRole("dialog").filter({ hasText: "Sacola" });
