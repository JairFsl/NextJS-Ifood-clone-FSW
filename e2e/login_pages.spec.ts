import { expect, test } from "@playwright/test";
import { db } from "./support/db";
import { signedInState } from "./support/test_user";

test.describe("visitante", () => {
  test("I1: ação que exige login abre a tela própria com o retorno guardado", async ({
    page,
  }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "Pizza Hut" },
    });
    await page.goto(`/restaurants/${restaurant.id}`);

    await page.getByRole("button", { name: "Favoritar restaurante" }).click();

    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
    expect(new URL(page.url()).searchParams.get("callbackUrl")).toContain(
      `/restaurants/${restaurant.id}`,
    );
    await expect(
      page.getByRole("heading", { name: "Entrar no FSW Food" }),
    ).toBeVisible();
  });

  for (const [code, message] of [
    ["Verification", "Este link de acesso expirou ou já foi usado."],
    ["AccessDenied", "O acesso foi negado."],
    ["QualquerOutro", "Não foi possível entrar. Tente novamente."],
  ]) {
    test(`I1: tela de erro explica o código ${code}`, async ({ page }) => {
      await page.goto(`/login/error?error=${code}`);

      await expect(
        page.getByRole("heading", { name: "Não foi possível entrar" }),
      ).toBeVisible();
      await expect(page.getByText(message)).toBeVisible();
      await page.getByRole("link", { name: "Voltar para o login" }).click();
      await expect(page).toHaveURL("/login");
    });
  }

  test("I1: conta de outro provedor é explicada na própria tela de login", async ({
    page,
  }) => {
    await page.goto("/login?error=OAuthAccountNotLinked");

    await expect(
      page.getByRole("alert").filter({
        hasText: "Entre pelo mesmo provedor que você usou da primeira vez.",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Entrar com Google" }),
    ).toBeVisible();
  });

  test("I1: falha ao enviar o link aparece no formulário", async ({
    page,
    baseURL,
  }) => {
    await page.route("**/api/auth/signin/email", (route) =>
      route.fulfill({
        json: { url: `${baseURL}/login/error?error=EmailSignin` },
      }),
    );
    await page.goto("/login");

    await page.getByLabel("E-mail").fill("cliente@example.test");
    await page.getByRole("button", { name: "Receber link de acesso" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Não foi possível enviar o link de acesso." }),
    ).toBeVisible();
    await expect(page).toHaveURL("/login");
  });

  test("I1: tela de confira seu e-mail funciona sem o endereço guardado", async ({
    page,
  }) => {
    await page.goto("/login/check-email");

    await expect(
      page.getByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeVisible();
    await expect(page.getByText("para o seu e-mail")).toBeVisible();
    await expect(page.getByText("15 minutos")).toBeVisible();
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });

  test("I1: quem já entrou vai direto para o retorno pedido", async ({
    page,
  }) => {
    await page.goto("/login?callbackUrl=%2Forders");

    await expect(page).toHaveURL("/orders");
  });

  test("I1: retorno para outro site é trocado pela home", async ({ page }) => {
    await page.route("https://evil.example/**", (route) =>
      route.fulfill({ body: "evil" }),
    );

    await page.goto(
      `/login?callbackUrl=${encodeURIComponent("https://evil.example/roubo")}`,
    );

    await expect(page).toHaveURL("/");
  });
});
