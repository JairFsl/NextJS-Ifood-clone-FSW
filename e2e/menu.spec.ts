import { expect, Page, test } from "@playwright/test";
import { db } from "./support/db";
import { signedInState, TEST_USER } from "./support/test_user";

const openMenu = (page: Page) =>
  page.getByRole("button", { name: "Abrir menu" }).click();

test("C5: categorias do menu vêm do banco e abrem a página da categoria", async ({
  page,
}) => {
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });

  await page.goto("/");
  await openMenu(page);
  const links = page
    .getByRole("navigation", { name: "Categorias" })
    .getByRole("link");

  await expect(links).toHaveText(categories.map(({ name }) => name));
  expect(
    await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href")),
    ),
  ).toEqual(categories.map(({ id }) => `/categories/${id}/products`));

  const pizzas = categories.find(({ name }) => name === "Pizzas")!;
  await links.filter({ hasText: "Pizzas" }).click();

  await expect(page).toHaveURL(`/categories/${pizzas.id}/products`);
  await expect(page.getByRole("heading", { name: "Pizzas" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Categorias" }),
  ).toBeHidden();
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });

  for (const [name, initials] of [
    ["Fulano", "F"],
    ["Maria da Silva", "MS"],
  ]) {
    test(`C6: menu mostra as iniciais de "${name}"`, async ({ page }) => {
      const errors: Error[] = [];
      page.on("pageerror", (error) => errors.push(error));
      await db.user.update({ where: { id: TEST_USER.id }, data: { name } });

      try {
        await page.goto("/");
        await openMenu(page);

        await expect(page.getByRole("heading", { name })).toBeVisible();
        await expect(page.getByText(initials, { exact: true })).toBeVisible();
        expect(errors).toEqual([]);
      } finally {
        await db.user.update({
          where: { id: TEST_USER.id },
          data: { name: TEST_USER.name },
        });
      }
    });
  }
});
