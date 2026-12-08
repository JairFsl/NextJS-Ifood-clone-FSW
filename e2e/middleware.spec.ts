import { expect, test } from "@playwright/test";
import {
  createPasswordUser,
  submitPasswordLogin,
  waitForNextSecond,
} from "./support/accounts";
import { db } from "./support/db";
import { createSessionCookie } from "./support/session";

const EMAIL = "rota.protegida@example.test";

test.beforeEach(async () => {
  await db.user.deleteMany({ where: { email: EMAIL } });
});

for (const path of [
  "/orders",
  "/favoriteRestaurants",
  "/account",
  "/admin/orders",
]) {
  test(`G3: visitante em ${path} é levado ao login antes da página carregar`, async ({
    request,
    baseURL,
  }) => {
    const response = await request.get(path, { maxRedirects: 0 });

    expect(response.status()).toBe(307);
    const location = new URL(response.headers().location, baseURL);
    expect(location.pathname).toBe("/login");
    expect(
      new URL(location.searchParams.get("callbackUrl")!, baseURL).pathname,
    ).toBe(path);
  });
}

test("G3: depois do login a pessoa volta para a página protegida", async ({
  page,
}) => {
  await createPasswordUser(EMAIL);

  await page.goto("/orders");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await submitPasswordLogin(page, EMAIL);

  await expect(page).toHaveURL("/orders");
  await expect(
    page.getByRole("heading", { name: "Meus Pedidos" }),
  ).toBeVisible();
});

test("G3: sessão encerrada por troca de senha também vai para o login", async ({
  page,
  context,
}) => {
  const user = await createPasswordUser(EMAIL);
  await context.addCookies([await createSessionCookie(user)]);
  await waitForNextSecond(page);
  await db.user.update({
    where: { id: user.id },
    data: { passwordChangedAt: new Date() },
  });

  await page.goto("/orders");

  await expect(page).toHaveURL("/login?callbackUrl=%2Forders");
});
