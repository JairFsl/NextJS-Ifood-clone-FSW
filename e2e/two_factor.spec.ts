import { BrowserContext, expect, Page, test } from "@playwright/test";
import {
  createPasswordUser,
  PASSWORD,
  sessionUser,
  setTwoFactorCode,
  submitPasswordLogin,
  waitForNextSecond,
} from "./support/accounts";
import { db } from "./support/db";
import { createSessionCookie } from "./support/session";

const EMAIL = "conta.segura@example.test";
const NEW_PASSWORD = "nova-senha-segura";

const alertWith = (page: Page, text: string) =>
  page.getByRole("alert").filter({ hasText: text });

const signInAs = async (
  context: BrowserContext,
  user: { id: string; email: string | null },
) => context.addCookies([await createSessionCookie(user)]);

test.beforeEach(async () => {
  await db.user.deleteMany({ where: { email: EMAIL } });
});

test.describe("G5: Minha conta", () => {
  test("o menu leva à página Minha conta, sem erro de hidratação", async ({
    page,
    context,
  }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await signInAs(context, await createPasswordUser(EMAIL));

    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("link", { name: "Minha conta" }).click();

    await expect(page).toHaveURL("/account");
    await expect(
      page.getByRole("heading", { name: "Minha conta" }),
    ).toBeVisible();
    await expect(page.getByText(EMAIL)).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    expect(errors).toEqual([]);
  });

  test("conta sem senha cria a primeira senha e entra de novo com ela", async ({
    page,
    context,
  }) => {
    const user = await db.user.create({
      data: { name: "Só Google", email: EMAIL, emailVerified: new Date() },
    });
    await signInAs(context, user);
    await waitForNextSecond(page);

    await page.goto("/account");
    await expect(page.getByLabel("Senha atual")).toHaveCount(0);
    await expect(
      page.getByText("Crie uma senha para poder ligar a verificação"),
    ).toBeVisible();
    await page.getByLabel("Nova senha", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Confirme a nova senha").fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Criar senha" }).click();

    await expect(page).toHaveURL("/login?notice=password-changed");
    expect(await sessionUser(page)).toBeUndefined();
    await submitPasswordLogin(page, EMAIL, NEW_PASSWORD);
    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({ id: user.id });
  });

  test("trocar a senha exige a atual e encerra as outras sessões", async ({
    page,
    context,
    browser,
  }) => {
    const user = await createPasswordUser(EMAIL);
    await signInAs(context, user);
    const otherDevice = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    await signInAs(otherDevice, user);
    await waitForNextSecond(page);

    await page.goto("/account");
    await page.getByLabel("Senha atual").fill("senha-errada");
    await page.getByLabel("Nova senha", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Confirme a nova senha").fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Alterar senha" }).click();
    await expect(alertWith(page, "Senha incorreta.")).toBeVisible();

    await page.getByLabel("Senha atual").fill(PASSWORD);
    await page.getByRole("button", { name: "Alterar senha" }).click();

    await expect(page).toHaveURL("/login?notice=password-changed");
    expect(await sessionUser(await otherDevice.newPage())).toBeUndefined();
    await otherDevice.close();
    await submitPasswordLogin(page, EMAIL, NEW_PASSWORD);
    await expect(page).toHaveURL("/");
  });

  test("ligar e desligar a verificação pede a senha", async ({
    page,
    context,
  }) => {
    const user = await createPasswordUser(EMAIL);
    await signInAs(context, user);
    await page.goto("/account");
    await expect(page.getByText("Desativada")).toBeVisible();

    await page.getByLabel("Confirme sua senha").fill("senha-errada");
    await page.getByRole("button", { name: "Ativar verificação" }).click();
    await expect(alertWith(page, "Senha incorreta.")).toBeVisible();

    await page.getByLabel("Confirme sua senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Ativar verificação" }).click();
    await expect(page.getByText("Ativada", { exact: true })).toBeVisible();
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: user.id } }))
        .twoFactorEnabled,
    ).toBe(true);

    await page.getByLabel("Confirme sua senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Desativar verificação" }).click();
    await expect(page.getByText("Desativada")).toBeVisible();
  });
});

test.describe("G5: login com verificação em duas etapas", () => {
  test("a senha certa pede o código do e-mail, e o código entra", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL, { twoFactor: true });

    await page.goto("/login");
    await submitPasswordLogin(page, EMAIL);

    await expect(page.getByRole("status")).toContainText(
      "Enviamos um código de 6 dígitos",
    );
    expect(await sessionUser(page)).toBeUndefined();
    expect(
      await db.authToken.count({
        where: { userId: user.id, type: "TWO_FACTOR" },
      }),
    ).toBe(1);

    await setTwoFactorCode(user.id, "123456");
    await page.getByLabel("Código recebido por e-mail").fill("123456");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();

    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({ id: user.id });
    expect(
      await db.authToken.count({
        where: { userId: user.id, type: "TWO_FACTOR" },
      }),
    ).toBe(0);
  });

  test("código errado é recusado e a última tentativa invalida o código", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL, { twoFactor: true });
    await page.goto("/login");
    await submitPasswordLogin(page, EMAIL);
    await expect(page.getByLabel("Código recebido por e-mail")).toBeVisible();
    await setTwoFactorCode(user.id, "123456");
    await db.authToken.updateMany({
      where: { userId: user.id, type: "TWO_FACTOR" },
      data: { attempts: 4 },
    });

    const code = page.getByLabel("Código recebido por e-mail");
    await code.fill("000000");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(alertWith(page, "Código incorreto ou vencido")).toBeVisible();

    await code.fill("123456");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(alertWith(page, "Código incorreto ou vencido")).toBeVisible();
    expect(await sessionUser(page)).toBeUndefined();
  });

  test("o código precisa ter 6 dígitos", async ({ page }) => {
    await createPasswordUser(EMAIL, { twoFactor: true });
    await page.goto("/login");
    await submitPasswordLogin(page, EMAIL);

    await page.getByLabel("Código recebido por e-mail").fill("12a");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();

    await expect(page.getByText("O código tem 6 dígitos.")).toBeVisible();
  });
});
