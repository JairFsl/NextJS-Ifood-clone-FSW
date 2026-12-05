import { expect, test } from "@playwright/test";
import { db, resetTestUserData } from "./support/db";
import { signedInState, TEST_USER } from "./support/test_user";

const SEARCH_PIZZA_HUT = "/restaurants?search=Pizza%20Hut";

const countFavorites = () =>
  db.favoriteRestaurants.count({ where: { userId: TEST_USER.id } });

test.describe("visitante", () => {
  test("A2: coração abre o login em vez da página do restaurante", async ({
    page,
  }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await page.getByRole("button", { name: "Favoritar restaurante" }).click();

    await expect(page).toHaveURL(/\/api\/auth\/signin/);
  });

  test("A4: favoritos sem login voltam para a home", async ({ page }) => {
    await page.goto("/favoriteRestaurants");

    await expect(page).toHaveURL("/");
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("A2/A4: favoritar lista o restaurante e desfavoritar remove", async ({
    page,
  }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await page.getByRole("button", { name: "Favoritar restaurante" }).click();

    await expect(page).toHaveURL(SEARCH_PIZZA_HUT);
    await expect.poll(countFavorites).toBe(1);

    await page.goto("/favoriteRestaurants");
    const card = page.getByRole("link", { name: /Pizza Hut/ });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Favoritar restaurante" }).click();

    await expect(card).toHaveCount(0);
    await expect.poll(countFavorites).toBe(0);
  });
});
