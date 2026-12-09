import { expect, Page, test } from "@playwright/test";
import { cartSheet, CART_STORAGE_KEY, readStoredCart } from "./support/cart";
import { createTestOrder, db, resetTestUserData } from "./support/db";
import {
  readSignedInCookies,
  signedInState,
  TEST_USER,
} from "./support/test_user";

/** Adds a seed product to the cart from its page, which opens the cart sheet. */
async function addProductToCart(page: Page, restaurantName: string) {
  const product = await db.product.findFirstOrThrow({
    where: { restaurant: { name: restaurantName } },
    orderBy: { name: "asc" },
  });

  await page.goto(`/products/${product.id}`);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(cartSheet(page).getByText(product.name)).toBeVisible();

  return product;
}

const openHeaderCart = (page: Page) =>
  page.getByRole("button", { name: "Abrir sacola" }).click();

test.describe("visitante", () => {
  test("C9: sacola no header mostra a quantidade e abre a sacola", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("cart-count")).toHaveCount(0);

    const product = await addProductToCart(page, "The Burguer King");
    await page.goto("/");

    await expect(page.getByTestId("cart-count")).toHaveText("1");
    await openHeaderCart(page);
    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
  });

  test("C11: sacola continua depois de recarregar a página", async ({
    page,
  }) => {
    const product = await addProductToCart(page, "The Burguer King");

    await page.reload();
    await page.goto("/");
    await openHeaderCart(page);

    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
    expect(await readStoredCart(page)).toEqual([
      expect.objectContaining({ id: product.id, quantity: 1 }),
    ]);
  });

  test("C11: sacola continua depois do login e o pedido é finalizado", async ({
    page,
    context,
  }) => {
    const product = await addProductToCart(page, "The Burguer King");
    await page.getByRole("button", { name: "Finalizar Pedido" }).click();
    await expect(page).toHaveURL(/\/login\?callbackUrl=/);

    await context.addCookies(readSignedInCookies());
    await resetTestUserData();
    await page.goto("/");
    await openHeaderCart(page);
    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
    await page.getByRole("button", { name: "Finalizar Pedido" }).click();

    await expect(page.getByText("Pedido realizado com sucesso!")).toBeVisible();
    expect(await db.order.count({ where: { userId: TEST_USER.id } })).toBe(1);
    expect(await readStoredCart(page)).toEqual([]);
  });

  test("C11: sacola salva inválida é descartada sem quebrar a página", async ({
    page,
  }) => {
    await page.addInitScript((key) => {
      localStorage.setItem(key, '[{"id":"x","quantity":"muitos"}');
    }, CART_STORAGE_KEY);

    await page.goto("/");

    await expect(page.getByTestId("cart-count")).toHaveCount(0);
    await addProductToCart(page, "The Burguer King");
    expect(await readStoredCart(page)).toHaveLength(1);
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("C1: refazer pedido adiciona todos os produtos com as quantidades", async ({
    page,
  }) => {
    const { products } = await createTestOrder({
      restaurantName: "Pizza Hut",
      productCount: 3,
    });

    await page.goto("/orders");
    await page.getByRole("button", { name: "Adicionar à Sacola" }).click();

    for (const { product } of products) {
      await expect(cartSheet(page).getByText(product.name)).toBeVisible();
    }
    expect(await readStoredCart(page)).toEqual(
      products.map(({ product, quantity }) =>
        expect.objectContaining({ id: product.id, quantity }),
      ),
    );
  });

  test("C1: refazer pedido de outro restaurante troca a sacola inteira", async ({
    page,
  }) => {
    const { products } = await createTestOrder({
      restaurantName: "Pizza Hut",
      productCount: 3,
    });
    await addProductToCart(page, "The Burguer King");

    await page.goto("/orders");
    await page.getByRole("button", { name: "Adicionar à Sacola" }).click();
    await page
      .getByRole("button", { name: "Limpar e Adicionar Produto" })
      .click();

    expect(await readStoredCart(page)).toEqual(
      products.map(({ product, quantity }) =>
        expect.objectContaining({ id: product.id, quantity }),
      ),
    );
  });

  test("C1: refazer o mesmo pedido soma as quantidades", async ({ page }) => {
    const { products } = await createTestOrder({
      restaurantName: "Pizza Hut",
      productCount: 2,
    });

    await page.goto("/orders");
    const addButton = page.getByRole("button", { name: "Adicionar à Sacola" });
    await addButton.click();
    await page.keyboard.press("Escape");
    await addButton.click();

    expect(await readStoredCart(page)).toEqual(
      products.map(({ product, quantity }) =>
        expect.objectContaining({ id: product.id, quantity: quantity * 2 }),
      ),
    );
  });

  test("H3: a mesma sacola abre pelo banner, pelo header e por Meus Pedidos", async ({
    page,
  }) => {
    const { restaurant, products } = await createTestOrder({
      restaurantName: "Pizza Hut",
      productCount: 2,
    });
    const [{ product }] = products;
    const closeCart = () => page.keyboard.press("Escape");

    await page.goto("/orders");
    await page.getByRole("button", { name: "Adicionar à Sacola" }).click();
    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
    await closeCart();
    await expect(cartSheet(page)).toHaveCount(0);

    await openHeaderCart(page);
    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
    await closeCart();

    await page.goto(`/restaurants/${restaurant.id}`);
    await page.getByRole("button", { name: "Ver Sacola" }).click();
    await expect(cartSheet(page)).toHaveCount(1);
    await expect(cartSheet(page).getByText(product.name)).toBeVisible();
  });

  test("R: produto que saiu do cardápio sai da sacola com um aviso que some quando a sacola muda", async ({
    page,
  }) => {
    const product = await addProductToCart(page, "Pizza Hut");
    await page.evaluate((key) => {
      const [item] = JSON.parse(localStorage.getItem(key)!);
      const removed = {
        ...item,
        id: crypto.randomUUID(),
        name: "Prato Antigo",
      };
      localStorage.setItem(key, JSON.stringify([item, removed]));
    }, CART_STORAGE_KEY);
    await page.goto("/");
    await openHeaderCart(page);
    await expect(cartSheet(page).getByText("Prato Antigo")).toBeVisible();

    await page.getByRole("button", { name: "Finalizar Pedido" }).click();

    const notice = cartSheet(page).getByRole("alert");
    await expect(notice).toHaveText(/Alguns itens não estão mais disponíveis/);
    await expect(cartSheet(page).getByText("Prato Antigo")).toHaveCount(0);
    expect(await readStoredCart(page)).toEqual([
      expect.objectContaining({ id: product.id }),
    ]);
    expect(await db.order.count({ where: { userId: TEST_USER.id } })).toBe(0);

    await cartSheet(page)
      .getByRole("button", { name: "Aumentar quantidade" })
      .click();
    await expect(notice).toHaveCount(0);

    await page.getByRole("button", { name: "Finalizar Pedido" }).click();
    await expect(page.getByText("Pedido realizado com sucesso!")).toBeVisible();
  });

  test("C11: sair da conta limpa a sacola salva", async ({ page, baseURL }) => {
    await page.route("**/api/auth/signout", (route) =>
      route.fulfill({ json: { url: `${baseURL}/` } }),
    );
    await addProductToCart(page, "The Burguer King");

    await page.goto("/");
    await expect(page.getByTestId("cart-count")).toHaveText("1");
    await page.getByRole("button", { name: "Abrir menu" }).click();
    const reload = page.waitForEvent("framenavigated");
    await page.getByRole("button", { name: "Sair da conta" }).click();
    await reload;
    await page.waitForLoadState();

    await expect(page.getByTestId("cart-count")).toHaveCount(0);
    expect(await readStoredCart(page)).toEqual([]);
  });
});
