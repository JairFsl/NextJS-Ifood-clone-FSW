import { expect, Page, test } from "@playwright/test";
import { db, resetTestUserData } from "./support/db";
import { signedInState, TEST_USER } from "./support/test_user";

const countOrders = () => db.order.count({ where: { userId: TEST_USER.id } });

/** Adds a seed product to the cart, which opens the cart sheet. */
async function addProductToCart(page: Page) {
  const product = await db.product.findFirstOrThrow({
    where: { restaurant: { name: "The Burguer King" } },
    orderBy: { name: "asc" },
  });

  await page.goto(`/products/${product.id}`);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByRole("dialog").getByText(product.name)).toBeVisible();

  return product;
}

test.describe("visitante", () => {
  test("A6: finalizar pedido sem login abre o login", async ({ page }) => {
    await addProductToCart(page);
    await page.getByRole("button", { name: "Finalizar Pedido" }).click();

    await expect(page).toHaveURL(/\/api\/auth\/signin/);
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("A6: pedido salvo esvazia a sacola e mostra sucesso", async ({
    page,
  }) => {
    const product = await addProductToCart(page);
    await page.getByRole("button", { name: "Finalizar Pedido" }).click();

    await expect(page.getByText("Pedido realizado com sucesso!")).toBeVisible();
    await expect(page.getByRole("dialog").getByText(product.name)).toHaveCount(
      0,
    );

    const orders = await db.order.findMany({
      where: { userId: TEST_USER.id },
      include: { products: true },
    });
    expect(orders).toHaveLength(1);
    expect(orders[0].status).toBe("CONFIRMED");
    expect(orders[0].products[0].productId).toBe(product.id);
  });

  test("A6: falha no servidor mantém a sacola e mostra o erro", async ({
    page,
  }) => {
    const product = await addProductToCart(page);
    await page.route("**/*", (route) =>
      route.request().headers()["next-action"]
        ? route.abort()
        : route.continue(),
    );

    await page.getByRole("button", { name: "Finalizar Pedido" }).click();

    await expect(
      page.getByText("Não foi possível finalizar o pedido. Tente novamente."),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText(product.name),
    ).toBeVisible();
    await expect(page.getByText("Pedido realizado com sucesso!")).toBeHidden();
    expect(await countOrders()).toBe(0);
  });
});
