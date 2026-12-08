import { expect, test } from "@playwright/test";
import {
  createLinkToken,
  createPasswordUser,
  PASSWORD,
  sessionUser,
  submitPasswordLogin,
  waitForNextSecond,
} from "./support/accounts";
import { db } from "./support/db";
import { createSessionCookie } from "./support/session";
import { TEST_USER } from "./support/test_user";

const EMAIL = "cliente.senha@example.test";
const NEW_PASSWORD = "outra-senha-forte";

const alertWith = (page: import("@playwright/test").Page, text: string) =>
  page.getByRole("alert").filter({ hasText: text });

test.beforeEach(async () => {
  await db.user.deleteMany({ where: { email: EMAIL } });
  await db.authToken.deleteMany({ where: { userId: TEST_USER.id } });
});

test.describe("G1: cadastro com senha", () => {
  test("cria a conta sem confirmar e pede para conferir o e-mail", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Criar conta" }).click();
    await expect(page).toHaveURL(/\/signup\?callbackUrl=/);

    await page.getByLabel("Nome").fill("Cliente Senha");
    await page.getByLabel("E-mail").fill("  Cliente.Senha@Example.TEST ");
    await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Confirme a senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(
      page.getByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeVisible();
    const user = await db.user.findUniqueOrThrow({
      where: { email: EMAIL },
      include: { authTokens: true },
    });
    expect(user.emailVerified).toBeNull();
    expect(user.passwordHash).toMatch(/^scrypt\$/);
    expect(user.authTokens.map(({ type }) => type)).toEqual([
      "EMAIL_VERIFICATION",
    ]);
  });

  test("valida os campos antes de enviar", async ({ page }) => {
    await page.goto("/signup");

    await page.getByLabel("Senha", { exact: true }).fill("curta");
    await page.getByLabel("Confirme a senha").fill("diferente");
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page.getByText("Informe seu nome.")).toBeVisible();
    await expect(page.getByText("Informe um e-mail válido.")).toBeVisible();
    await expect(
      page.getByText("A senha precisa ter pelo menos 8 caracteres."),
    ).toBeVisible();
    await expect(page.getByText("As senhas não são iguais.")).toBeVisible();
  });

  test("e-mail já cadastrado recebe a mesma resposta e a conta não muda", async ({
    page,
  }) => {
    await page.goto("/signup");
    await page.getByLabel("Nome").fill("Outra Pessoa");
    await page.getByLabel("E-mail").fill(TEST_USER.email);
    await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Confirme a senha").fill(PASSWORD);
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(
      page.getByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeVisible();
    const user = await db.user.findUniqueOrThrow({
      where: { id: TEST_USER.id },
      include: { authTokens: true },
    });
    expect(user).toMatchObject({ name: TEST_USER.name, passwordHash: null });
    expect(user.authTokens.map(({ type }) => type)).toEqual(["PASSWORD_RESET"]);
  });
});

test.describe("G1/G4: login com senha e confirmação do e-mail", () => {
  test("antes de confirmar o e-mail o login é recusado e um novo link sai", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL, { verified: false });

    await page.goto("/login");
    await submitPasswordLogin(page, EMAIL);

    await expect(alertWith(page, "Confirme seu e-mail")).toBeVisible();
    expect(await sessionUser(page)).toBeUndefined();
    expect(
      await db.authToken.count({
        where: { userId: user.id, type: "EMAIL_VERIFICATION" },
      }),
    ).toBe(1);
  });

  test("o link de confirmação confirma o e-mail e o login com senha entra", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL, { verified: false });
    const token = await createLinkToken(user.id, "EMAIL_VERIFICATION");

    await page.goto(`/login/verify-email?token=${token}`);
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: user.id } }))
        .emailVerified,
    ).toBeNull();
    await page.getByRole("button", { name: "Confirmar e-mail" }).click();

    await expect(page).toHaveURL("/login?notice=email-verified");
    await expect(page.getByRole("status")).toContainText("E-mail confirmado");

    await submitPasswordLogin(page, EMAIL.toUpperCase());

    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({
      id: user.id,
      email: EMAIL,
    });
  });

  test("link de confirmação usado ou vencido é recusado", async ({ page }) => {
    const user = await createPasswordUser(EMAIL, { verified: false });
    const expired = await createLinkToken(user.id, "EMAIL_VERIFICATION", -1000);

    await page.goto(`/login/verify-email?token=${expired}`);
    await page.getByRole("button", { name: "Confirmar e-mail" }).click();

    await expect(alertWith(page, "venceu ou já foi usado")).toBeVisible();
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: user.id } }))
        .emailVerified,
    ).toBeNull();
  });

  test("senha errada e e-mail desconhecido dão a mesma mensagem", async ({
    page,
  }) => {
    await createPasswordUser(EMAIL);
    await page.goto("/login");

    await submitPasswordLogin(page, EMAIL, "senha-errada");
    await expect(alertWith(page, "E-mail ou senha incorretos.")).toBeVisible();

    await submitPasswordLogin(page, "ninguem@example.test");
    await expect(alertWith(page, "E-mail ou senha incorretos.")).toBeVisible();
    expect(await sessionUser(page)).toBeUndefined();
  });

  test("a quinta senha errada bloqueia o login com senha por 15 minutos", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL);
    await db.user.update({
      where: { id: user.id },
      data: { failedSignInCount: 4 },
    });
    await page.goto("/login");

    await submitPasswordLogin(page, EMAIL, "senha-errada");
    await expect(alertWith(page, "E-mail ou senha incorretos.")).toBeVisible();
    const locked = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(locked.signInLockedUntil!.getTime()).toBeGreaterThan(
      Date.now() + 14 * 60 * 1000,
    );

    await submitPasswordLogin(page, EMAIL);
    await expect(alertWith(page, "Muitas tentativas")).toBeVisible();
    expect(await sessionUser(page)).toBeUndefined();
  });

  test("conta sem senha (Google ou link) não entra com senha", async ({
    page,
  }) => {
    await page.goto("/login");

    await submitPasswordLogin(page, TEST_USER.email);

    await expect(alertWith(page, "E-mail ou senha incorretos.")).toBeVisible();
  });
});

test.describe("G4: esqueci minha senha", () => {
  test("o link cria uma nova senha, encerra as sessões abertas e a nova senha entra", async ({
    page,
    browser,
  }) => {
    const user = await createPasswordUser(EMAIL);
    const otherDevice = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    await otherDevice.addCookies([await createSessionCookie(user)]);
    expect(await sessionUser(await otherDevice.newPage())).toMatchObject({
      id: user.id,
    });
    await waitForNextSecond(page);

    await page.goto("/login");
    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    await expect(page).toHaveURL("/login/forgot-password");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByRole("button", { name: "Enviar link" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Se houver uma conta com esse e-mail",
    );
    expect(
      await db.authToken.count({
        where: { userId: user.id, type: "PASSWORD_RESET" },
      }),
    ).toBe(1);

    const token = await createLinkToken(user.id, "PASSWORD_RESET");
    await page.goto(`/login/reset-password?token=${token}`);
    await page.getByLabel("Nova senha", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Confirme a nova senha").fill(NEW_PASSWORD);
    await page.getByRole("button", { name: "Salvar nova senha" }).click();

    await expect(page).toHaveURL("/login?notice=password-reset");
    expect(await sessionUser(await otherDevice.newPage())).toBeUndefined();
    await otherDevice.close();

    await submitPasswordLogin(page, EMAIL, PASSWORD);
    await expect(alertWith(page, "E-mail ou senha incorretos.")).toBeVisible();
    await submitPasswordLogin(page, EMAIL, NEW_PASSWORD);
    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({ id: user.id });
  });

  test("o link de nova senha só funciona uma vez", async ({ page }) => {
    const user = await createPasswordUser(EMAIL);
    const token = await createLinkToken(user.id, "PASSWORD_RESET");

    for (const expectation of ["ok", "used"]) {
      await page.goto(`/login/reset-password?token=${token}`);
      await page.getByLabel("Nova senha", { exact: true }).fill(NEW_PASSWORD);
      await page.getByLabel("Confirme a nova senha").fill(NEW_PASSWORD);
      await page.getByRole("button", { name: "Salvar nova senha" }).click();

      if (expectation === "ok") {
        await expect(page).toHaveURL("/login?notice=password-reset");
      } else {
        await expect(alertWith(page, "venceu ou já foi usado")).toBeVisible();
      }
    }
  });

  test("conta do Google ganha uma senha e o e-mail fica confirmado", async ({
    page,
  }) => {
    await db.user.update({
      where: { id: TEST_USER.id },
      data: { emailVerified: null },
    });
    const token = await createLinkToken(TEST_USER.id, "PASSWORD_RESET");

    try {
      await page.goto(`/login/reset-password?token=${token}`);
      await page.getByLabel("Nova senha", { exact: true }).fill(NEW_PASSWORD);
      await page.getByLabel("Confirme a nova senha").fill(NEW_PASSWORD);
      await page.getByRole("button", { name: "Salvar nova senha" }).click();
      await expect(page).toHaveURL("/login?notice=password-reset");

      const user = await db.user.findUniqueOrThrow({
        where: { id: TEST_USER.id },
      });
      expect(user.passwordHash).toMatch(/^scrypt\$/);
      expect(user.emailVerified).not.toBeNull();
    } finally {
      await db.user.update({
        where: { id: TEST_USER.id },
        data: { passwordHash: null, passwordChangedAt: null },
      });
    }
  });
});

test.describe("G4: limite de e-mails", () => {
  test("pedir o link de nova senha de novo em menos de um minuto não envia outro", async ({
    page,
  }) => {
    const user = await createPasswordUser(EMAIL);
    const resetTokenIds = async () =>
      (
        await db.authToken.findMany({
          where: { userId: user.id, type: "PASSWORD_RESET" },
          select: { id: true },
        })
      ).map(({ id }) => id);
    const requestReset = async () => {
      await page.goto("/login/forgot-password");
      await page.getByLabel("E-mail").fill(EMAIL);
      await page.getByRole("button", { name: "Enviar link" }).click();
      await expect(page.getByRole("status")).toBeVisible();
    };

    await requestReset();
    const first = await resetTokenIds();
    await requestReset();

    expect(first).toHaveLength(1);
    expect(await resetTokenIds()).toEqual(first);
  });

  test("um segundo link de acesso em menos de um minuto é recusado", async ({
    page,
  }) => {
    await db.verificationToken.deleteMany({ where: { identifier: EMAIL } });

    await page.goto("/login");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByRole("button", { name: "Receber link de acesso" }).click();
    await expect(page).toHaveURL("/login/check-email");

    await page.goto("/login");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByRole("button", { name: "Receber link de acesso" }).click();

    await expect(alertWith(page, "espere um minuto")).toBeVisible();
    await expect(page).toHaveURL("/login");
  });
});
