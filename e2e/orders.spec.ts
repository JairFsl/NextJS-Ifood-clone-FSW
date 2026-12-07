import { expect, test } from "@playwright/test";
import { createTestOrder, resetTestUserData } from "./support/db";
import { signedInState } from "./support/test_user";

test.use({ storageState: signedInState });
test.beforeEach(resetTestUserData);

test("C8: Meus Pedidos mostra o pedido mais recente primeiro", async ({
  page,
}) => {
  await createTestOrder({
    restaurantName: "Pizza Hut",
    createdAt: new Date("2026-01-01T12:00:00Z"),
  });
  await createTestOrder({
    restaurantName: "The Burguer King",
    createdAt: new Date("2026-03-01T12:00:00Z"),
  });
  await createTestOrder({
    restaurantName: "Omni Sushi",
    createdAt: new Date("2026-02-01T12:00:00Z"),
  });

  await page.goto("/orders");

  await expect(page.locator('a[href^="/restaurants/"]')).toHaveText([
    "The Burguer King",
    "Omni Sushi",
    "Pizza Hut",
  ]);
});
