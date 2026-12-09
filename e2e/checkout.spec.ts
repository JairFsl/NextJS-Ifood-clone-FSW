import { expect, Page, test } from "@playwright/test";
import { db, resetTestUserData } from "./support/db";
import {
  callServerAction,
  captureServerAction,
  rewriteServerActions,
} from "./support/server_actions";
import { signedInState, TEST_USER } from "./support/test_user";

const ORDER_ERROR = "Não foi possível finalizar o pedido. Tente novamente.";
const ORDER_REFUSED =
  /Não foi possível finalizar o pedido|não estão mais disponíveis/;

const countOrders = () => db.order.count({ where: { userId: TEST_USER.id } });

/** Adds a seed product to the cart, which opens the cart sheet. */
async function addProductToCart(page: Page) {
  const product = await db.product.findFirstOrThrow({
    where: { restaurant: { name: "The Burguer King" } },
    include: { restaurant: true },
    orderBy: { name: "asc" },
  });

  await page.goto(`/products/${product.id}`);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByRole("dialog").getByText(product.name)).toBeVisible();

  return product;
}

const finishOrder = (page: Page) =>
  page.getByRole("button", { name: "Finalizar Pedido" }).click();

test.describe("visitante", () => {
  test("A6: finalizar pedido sem login abre o login", async ({ page }) => {
    await addProductToCart(page);
    await finishOrder(page);

    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  });

  test("B1: chamada direta à action sem login não cria pedido", async ({
    browser,
    baseURL,
    playwright,
  }) => {
    const signedIn = await browser.newContext({
      baseURL,
      storageState: signedInState,
    });
    const page = await signedIn.newPage();
    const product = await addProductToCart(page);
    const action = await captureServerAction(page, () => finishOrder(page));
    await signedIn.close();

    const ordersBefore = await db.order.count();
    const visitor = await playwright.request.newContext();
    const response = await callServerAction(visitor, action, [
      [{ productId: product.id, quantity: 1 }],
    ]);

    expect(await response.text()).toContain("UNAUTHENTICATED");
    expect(await db.order.count()).toBe(ordersBefore);
    await visitor.dispose();
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("A6: pedido salvo esvazia a sacola e mostra sucesso", async ({
    page,
  }) => {
    const product = await addProductToCart(page);
    await finishOrder(page);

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

    await finishOrder(page);

    await expect(page.getByText(ORDER_ERROR)).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText(product.name),
    ).toBeVisible();
    await expect(page.getByText("Pedido realizado com sucesso!")).toBeHidden();
    expect(await countOrders()).toBe(0);
  });

  test("B1: preço, usuário e status enviados pelo cliente são ignorados", async ({
    page,
  }) => {
    const product = await addProductToCart(page);
    await rewriteServerActions(page, ([items]) => [
      (items as object[]).map((item) => ({
        ...item,
        quantity: 2,
        price: 0.01,
        totalPrice: 0.01,
        userId: "forged-user",
        status: "FINISHED",
      })),
    ]);

    await finishOrder(page);
    await expect(page.getByText("Pedido realizado com sucesso!")).toBeVisible();

    const order = await db.order.findFirstOrThrow({
      where: { userId: TEST_USER.id },
      include: { products: true },
    });
    const discountedPrice =
      Number(product.price) * (1 - product.discountPercentage / 100);
    const expectedTotal =
      discountedPrice * 2 + Number(product.restaurant.deliveryFee);

    expect(order.status).toBe("CONFIRMED");
    expect(order.products).toEqual([
      expect.objectContaining({ productId: product.id, quantity: 2 }),
    ]);
    expect(Number(order.totalPrice)).toBeCloseTo(expectedTotal, 2);
  });

  test("B1: produtos de restaurantes diferentes são recusados", async ({
    page,
  }) => {
    const otherProduct = await db.product.findFirstOrThrow({
      where: { restaurant: { name: "Omni Sushi" } },
    });
    await addProductToCart(page);
    await rewriteServerActions(page, ([items]) => [
      [...(items as object[]), { productId: otherProduct.id, quantity: 1 }],
    ]);

    await finishOrder(page);

    await expect(page.getByText(ORDER_ERROR)).toBeVisible();
    expect(await countOrders()).toBe(0);
  });

  const forgedPayloads = {
    "quantidade zero": (productId: string) => [[{ productId, quantity: 0 }]],
    "quantidade fracionada": (productId: string) => [
      [{ productId, quantity: 1.5 }],
    ],
    "produto inexistente": () => [
      [{ productId: "00000000-0000-0000-0000-000000000000", quantity: 1 }],
    ],
    "pedido completo no formato antigo": (productId: string) => [
      {
        totalPrice: 0.01,
        subTotalPrice: 0.01,
        totalDiscount: 0,
        status: "FINISHED",
        user: { connect: { id: TEST_USER.id } },
        products: { createMany: { data: [{ productId, quantity: 1 }] } },
      },
    ],
  };

  for (const [name, buildArgs] of Object.entries(forgedPayloads)) {
    test(`B1: recusa ${name}`, async ({ page }) => {
      const product = await addProductToCart(page);
      await rewriteServerActions(page, () => buildArgs(product.id));

      await finishOrder(page);

      await expect(page.getByText(ORDER_REFUSED)).toBeVisible();
      expect(await countOrders()).toBe(0);
    });
  }
});
