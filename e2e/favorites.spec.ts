import { expect, Page, test } from "@playwright/test";
import { db, resetTestUserData } from "./support/db";
import {
  callServerAction,
  captureServerAction,
  rewriteServerActions,
} from "./support/server_actions";
import { signedInState, TEST_USER } from "./support/test_user";

const SEARCH_PIZZA_HUT = "/restaurants?search=Pizza%20Hut";

const findPizzaHut = () =>
  db.restaurant.findFirstOrThrow({ where: { name: "Pizza Hut" } });

const countFavorites = () =>
  db.favoriteRestaurants.count({ where: { userId: TEST_USER.id } });

const likeButton = (page: Page) =>
  page.getByRole("button", { name: "Favoritar restaurante" });

/** Clicks the heart and waits for the Server Action response. */
async function clickLikeAndWait(page: Page) {
  const response = page.waitForResponse((res) =>
    Boolean(res.request().headers()["next-action"]),
  );
  await likeButton(page).click();
  await response;
}

test.describe("visitante", () => {
  test("A2: coração abre o login em vez da página do restaurante", async ({
    page,
  }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await likeButton(page).click();

    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  });

  test("C2: coração da página do restaurante abre o login", async ({
    page,
  }) => {
    const restaurant = await findPizzaHut();
    await page.goto(`/restaurants/${restaurant.id}`);
    await likeButton(page).click();

    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  });

  test("A4/G3: favoritos sem login levam ao login", async ({ page }) => {
    await page.goto("/favoriteRestaurants");

    await expect(page).toHaveURL(/\/login\?callbackUrl=.*favoriteRestaurants/);
  });

  test("B2: chamada direta à action sem login não cria favorito", async ({
    browser,
    baseURL,
    playwright,
  }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "Pizza Hut" },
    });
    const signedIn = await browser.newContext({
      baseURL,
      storageState: signedInState,
    });
    const page = await signedIn.newPage();
    await page.goto(SEARCH_PIZZA_HUT);
    const action = await captureServerAction(page, () =>
      likeButton(page).click(),
    );
    await signedIn.close();

    const favoritesBefore = await db.favoriteRestaurants.count();
    const visitor = await playwright.request.newContext();
    const response = await callServerAction(visitor, action, [
      { restaurantId: restaurant.id, userId: TEST_USER.id },
    ]);

    expect(await response.text()).toContain("UNAUTHENTICATED");
    expect(await db.favoriteRestaurants.count()).toBe(favoritesBefore);
    await visitor.dispose();
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("A2/A4: favoritar lista o restaurante e desfavoritar remove", async ({
    page,
  }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await likeButton(page).click();

    await expect(page).toHaveURL(SEARCH_PIZZA_HUT);
    await expect.poll(countFavorites).toBe(1);

    await page.goto("/favoriteRestaurants");
    const card = page.getByRole("link", { name: /Pizza Hut/ });
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Favoritar restaurante" }).click();

    await expect(card).toHaveCount(0);
    await expect.poll(countFavorites).toBe(0);
  });

  test("C2: coração mostra se o restaurante é favorito", async ({ page }) => {
    const restaurant = await findPizzaHut();
    await db.favoriteRestaurants.create({
      data: { userId: TEST_USER.id, restaurantId: restaurant.id },
    });

    await page.goto(SEARCH_PIZZA_HUT);
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "true");

    await likeButton(page).click();
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "false");
    await expect.poll(countFavorites).toBe(0);

    await page.reload();
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "false");
  });

  test("C2: coração muda na hora, antes da resposta do servidor", async ({
    page,
  }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    let releaseAction = () => {};
    const actionHeld = new Promise<void>((resolve) => {
      releaseAction = resolve;
    });
    await page.route("**/*", async (route) => {
      if (route.request().headers()["next-action"]) await actionHeld;
      await route.continue();
    });

    await likeButton(page).click();
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "true");
    expect(await countFavorites()).toBe(0);

    releaseAction();
    await expect.poll(countFavorites).toBe(1);
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("C2: favoritar pela página do restaurante", async ({ page }) => {
    const restaurant = await findPizzaHut();
    await page.goto(`/restaurants/${restaurant.id}`);

    await likeButton(page).click();

    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "true");
    await expect.poll(countFavorites).toBe(1);
    await page.reload();
    await expect(likeButton(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("B2: userId enviado pelo cliente é ignorado", async ({ page }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await rewriteServerActions(page, ([input]) => [
      { ...(input as object), userId: "forged-user" },
    ]);

    await clickLikeAndWait(page);

    expect(await countFavorites()).toBe(1);
  });

  test("B2: restaurante inexistente é recusado", async ({ page }) => {
    await page.goto(SEARCH_PIZZA_HUT);
    await rewriteServerActions(page, ([input]) => [
      {
        ...(input as object),
        restaurantId: "00000000-0000-0000-0000-000000000000",
      },
    ]);

    await clickLikeAndWait(page);

    expect(await countFavorites()).toBe(0);
  });
});
