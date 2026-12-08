import { expect, Page, test } from "@playwright/test";
import { createTestOrder, db, resetTestUserData } from "./support/db";
import {
  callServerAction,
  captureServerAction,
  rewriteServerActions,
} from "./support/server_actions";
import { signedInState, TEST_USER } from "./support/test_user";

const OTHER_CUSTOMER = {
  id: "e2e-other-customer",
  name: "Outra Cliente",
  email: "outra@example.test",
};
const STATUS_ERROR = "Não foi possível alterar o status.";

const setTestUserRole = (role: "USER" | "ADMIN") =>
  db.user.update({ where: { id: TEST_USER.id }, data: { role } });

const statusSelect = (page: Page) =>
  page.getByRole("combobox", { name: "Status do pedido" });

const orderStatus = (orderId: string) =>
  db.order
    .findUniqueOrThrow({ where: { id: orderId }, select: { status: true } })
    .then(({ status }) => status);

async function createOrderOf(userId: string, restaurantName: string) {
  await createTestOrder({ restaurantName, userId });
  return db.order.findFirstOrThrow({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

async function openMenu(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
}

test("G6/G3: visitante não vê o painel e vai para o login", async ({
  page,
}) => {
  await page.goto("/admin/orders");

  await expect(page).toHaveURL(/\/login\?callbackUrl=.*admin%2Forders/);
  await expect(
    page.getByRole("heading", { name: "Entrar no FSW Food" }),
  ).toBeVisible();
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });

  test.beforeEach(async () => {
    await resetTestUserData();
    await db.$transaction([
      db.orderProduct.deleteMany({
        where: { order: { userId: OTHER_CUSTOMER.id } },
      }),
      db.order.deleteMany({ where: { userId: OTHER_CUSTOMER.id } }),
    ]);
    await db.user.upsert({
      where: { id: OTHER_CUSTOMER.id },
      create: OTHER_CUSTOMER,
      update: {},
    });
  });

  test("G6: cliente comum não vê o painel nem o link no menu", async ({
    page,
  }) => {
    await page.goto("/admin/orders");
    await expect(
      page.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeVisible();

    await openMenu(page);
    await expect(
      page.getByRole("link", { name: "Meus Pedidos" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Painel de pedidos" }),
    ).toHaveCount(0);
  });

  test("G6: admin vê os pedidos de todos e finaliza um pedido", async ({
    page,
  }) => {
    await setTestUserRole("ADMIN");
    const own = await createOrderOf(TEST_USER.id, "Pizza Hut");
    await createOrderOf(OTHER_CUSTOMER.id, "Omni Sushi");

    await openMenu(page);
    await page.getByRole("link", { name: "Painel de pedidos" }).click();
    await expect(page).toHaveURL("/admin/orders");

    const ownCard = page
      .getByTestId("admin-order")
      .filter({ hasText: "Pizza Hut" });
    await expect(
      page.getByTestId("admin-order").filter({ hasText: OTHER_CUSTOMER.name }),
    ).toBeVisible();

    await ownCard.getByRole("combobox").selectOption("FINISHED");
    await expect.poll(() => orderStatus(own.id)).toBe("FINISHED");

    await page.goto("/orders");
    await expect(page.getByText("Finalizado")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Avaliar restaurante" }),
    ).toBeVisible();
  });

  test("G6: status inválido é recusado e o select volta ao salvo", async ({
    page,
  }) => {
    await setTestUserRole("ADMIN");
    const order = await createOrderOf(OTHER_CUSTOMER.id, "Pizza Hut");
    await page.goto("/admin/orders");
    await rewriteServerActions(page, ([input]) => [
      { ...(input as object), status: "DELETED" },
    ]);

    await statusSelect(page).selectOption("PREPARING");

    await expect(page.getByText(STATUS_ERROR)).toBeVisible();
    await expect(statusSelect(page)).toHaveValue("CONFIRMED");
    expect(await orderStatus(order.id)).toBe("CONFIRMED");
  });

  test("G6: perder o papel de admin bloqueia a action na hora", async ({
    page,
    request,
  }) => {
    await setTestUserRole("ADMIN");
    const order = await createOrderOf(OTHER_CUSTOMER.id, "Pizza Hut");
    await page.goto("/admin/orders");
    const action = await captureServerAction(page, async () => {
      await statusSelect(page).selectOption("CANCELED");
    });

    await setTestUserRole("USER");
    const response = await callServerAction(request, action, [
      { orderId: order.id, status: "CANCELED" },
    ]);

    expect(await response.text()).toContain("FORBIDDEN");
    expect(await orderStatus(order.id)).toBe("CONFIRMED");
  });

  test("G6: chamada direta sem login é recusada", async ({
    page,
    playwright,
  }) => {
    await setTestUserRole("ADMIN");
    const order = await createOrderOf(OTHER_CUSTOMER.id, "Pizza Hut");
    await page.goto("/admin/orders");
    const action = await captureServerAction(page, async () => {
      await statusSelect(page).selectOption("CANCELED");
    });

    const visitor = await playwright.request.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const response = await callServerAction(visitor, action, [
      { orderId: order.id, status: "CANCELED" },
    ]);

    expect(await response.text()).toContain("UNAUTHENTICATED");
    expect(await orderStatus(order.id)).toBe("CONFIRMED");
    await visitor.dispose();
  });
});
