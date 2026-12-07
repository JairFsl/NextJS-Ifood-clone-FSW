import { expect, Page, test } from "@playwright/test";
import { createTestOrder, db, resetTestUserData } from "./support/db";
import {
  callServerAction,
  captureServerAction,
  rewriteServerActions,
} from "./support/server_actions";
import { signedInState, TEST_USER } from "./support/test_user";

const REVIEW_ERROR = "Não foi possível salvar a avaliação. Tente novamente.";

const ratingFormat = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Average rating of a restaurant as the app shows it. */
async function expectedRating(restaurantId: string) {
  const { _avg } = await db.restaurantReview.aggregate({
    where: { restaurantId },
    _avg: { rating: true },
  });
  return _avg.rating === null ? "Novo" : ratingFormat.format(_avg.rating);
}

/** Seed restaurants with or without reviews. */
const findRestaurants = (withReviews: boolean) =>
  db.restaurant.findMany({
    where: { reviews: withReviews ? { some: {} } : { none: {} } },
    orderBy: { name: "asc" },
  });

const findTestReviews = () =>
  db.restaurantReview.findMany({ where: { userId: TEST_USER.id } });

async function submitReview(page: Page, rating: number, comment?: string) {
  await page.getByRole("button", { name: `Nota ${rating}` }).click();
  if (comment !== undefined) {
    await page.getByLabel("Comentário (opcional)").fill(comment);
  }
  await page.getByRole("button", { name: "Enviar avaliação" }).click();
}

test.describe("visitante", () => {
  test("C10: restaurante sem avaliações mostra Novo", async ({ page }) => {
    const [restaurant] = await findRestaurants(false);

    await page.goto(`/restaurants/${restaurant.id}`);

    await expect(page.getByTestId("restaurant-rating")).toHaveText("Novo");
  });

  test("C10: nota é a média das avaliações, na página e na lista", async ({
    page,
  }) => {
    const restaurants = await findRestaurants(true);
    const ratings = await Promise.all(
      restaurants.map(({ id }) => expectedRating(id)),
    );
    const index = ratings.findIndex((rating) => rating !== "5,0");
    const [restaurant, rating] = [restaurants[index], ratings[index]];

    await page.goto(`/restaurants/${restaurant.id}`);
    await expect(page.getByTestId("restaurant-rating")).toHaveText(rating);

    await page.goto(
      `/restaurants?search=${encodeURIComponent(restaurant.name)}`,
    );
    await expect(
      page
        .locator(`a[href="/restaurants/${restaurant.id}"]`)
        .getByTestId("restaurant-rating"),
    ).toHaveText(rating);
  });

  test("C10: chamada direta à action sem login não cria avaliação", async ({
    browser,
    baseURL,
    playwright,
  }) => {
    await resetTestUserData();
    const { restaurant } = await createTestOrder({
      restaurantName: "Pizza Hut",
      status: "FINISHED",
    });
    const signedIn = await browser.newContext({
      baseURL,
      storageState: signedInState,
    });
    const page = await signedIn.newPage();
    await page.goto("/orders");
    await page.getByRole("button", { name: "Avaliar restaurante" }).click();
    await page.getByRole("button", { name: "Nota 5" }).click();
    const action = await captureServerAction(page, () =>
      page.getByRole("button", { name: "Enviar avaliação" }).click(),
    );
    await signedIn.close();

    const reviewsBefore = await db.restaurantReview.count();
    const visitor = await playwright.request.newContext();
    const response = await callServerAction(visitor, action, [
      { restaurantId: restaurant.id, rating: 5, userId: TEST_USER.id },
    ]);

    expect(await response.text()).toContain("UNAUTHENTICATED");
    expect(await db.restaurantReview.count()).toBe(reviewsBefore);
    await visitor.dispose();
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("C10: pedido finalizado permite avaliar e a nota é atualizada", async ({
    page,
  }) => {
    const { restaurant } = await createTestOrder({
      restaurantName: "Pizza Hut",
      status: "FINISHED",
    });

    await page.goto("/orders");
    await page.getByRole("button", { name: "Avaliar restaurante" }).click();
    await submitReview(page, 4, "  Chegou quentinha  ");

    await expect(
      page.getByRole("button", { name: /Editar avaliação/ }),
    ).toBeVisible();
    expect(await findTestReviews()).toEqual([
      expect.objectContaining({
        restaurantId: restaurant.id,
        rating: 4,
        comment: "Chegou quentinha",
      }),
    ]);

    await page.goto(`/restaurants/${restaurant.id}`);
    await expect(page.getByTestId("restaurant-rating")).toHaveText(
      await expectedRating(restaurant.id),
    );
  });

  test("C10: avaliar de novo edita a avaliação existente", async ({ page }) => {
    await createTestOrder({ restaurantName: "Pizza Hut", status: "FINISHED" });

    await page.goto("/orders");
    await page.getByRole("button", { name: "Avaliar restaurante" }).click();
    await submitReview(page, 4, "Boa");
    await page.getByRole("button", { name: /Editar avaliação/ }).click();

    await expect(page.getByRole("button", { name: "Nota 4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByLabel("Comentário (opcional)")).toHaveValue("Boa");
    await submitReview(page, 2, "");

    await expect
      .poll(findTestReviews)
      .toEqual([expect.objectContaining({ rating: 2, comment: null })]);
  });

  test("C10: pedido não finalizado não mostra a avaliação", async ({
    page,
  }) => {
    await createTestOrder({ restaurantName: "Pizza Hut" });

    await page.goto("/orders");

    await expect(
      page.getByRole("button", { name: "Adicionar à Sacola" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Avaliar restaurante" }),
    ).toHaveCount(0);
  });

  test("C10: nota fora de 1 a 5 é recusada", async ({ page }) => {
    await createTestOrder({ restaurantName: "Pizza Hut", status: "FINISHED" });
    await page.goto("/orders");
    await rewriteServerActions(page, ([input]) => [
      { ...(input as object), rating: 9 },
    ]);

    await page.getByRole("button", { name: "Avaliar restaurante" }).click();
    await submitReview(page, 5);

    await expect(page.getByText(REVIEW_ERROR)).toBeVisible();
    expect(await findTestReviews()).toEqual([]);
  });

  test("C10: restaurante sem pedido finalizado não pode ser avaliado", async ({
    page,
  }) => {
    await createTestOrder({ restaurantName: "Pizza Hut", status: "FINISHED" });
    const other = await db.restaurant.findFirstOrThrow({
      where: { name: "The Burguer King" },
    });
    await createTestOrder({ restaurantName: "The Burguer King" });
    await page.goto("/orders");
    await rewriteServerActions(page, ([input]) => [
      { ...(input as object), restaurantId: other.id },
    ]);

    await page.getByRole("button", { name: "Avaliar restaurante" }).click();
    await submitReview(page, 5);

    await expect(page.getByText(REVIEW_ERROR)).toBeVisible();
    expect(await findTestReviews()).toEqual([]);
  });
});
