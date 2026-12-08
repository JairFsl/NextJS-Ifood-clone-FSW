import { createHash, randomBytes } from "node:crypto";
import { APIRequestContext, expect, Page, test } from "@playwright/test";
import { db } from "./support/db";
import { createSessionCookie } from "./support/session";
import { TEST_USER } from "./support/test_user";

/** Starts an OAuth sign-in like the sign-in page does and returns where NextAuth redirects, without following it. */
async function signInRedirect(request: APIRequestContext, providerId: string) {
  const { csrfToken } = await (await request.get("/api/auth/csrf")).json();
  const response = await request.post(`/api/auth/signin/${providerId}`, {
    form: { csrfToken, callbackUrl: "/" },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(302);
  return new URL(response.headers().location);
}

test("G2/I1: página de login oferece Google, GitHub e o link por e-mail", async ({
  page,
}) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Entrar no FSW Food" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entrar com Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entrar com GitHub" }),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});

test("I1: botão do GitHub leva ao GitHub", async ({ page, baseURL }) => {
  await page.route("https://github.com/**", (route) =>
    route.fulfill({ body: "GitHub" }),
  );
  await page.goto("/login");

  await page.getByRole("button", { name: "Entrar com GitHub" }).click();

  await expect(page).toHaveURL(
    /^https:\/\/github\.com\/login\/oauth\/authorize/,
  );
  expect(new URL(page.url()).searchParams.get("redirect_uri")).toBe(
    `${baseURL}/api/auth/callback/github`,
  );
});

test("G2: login com GitHub leva ao GitHub com o callback do app", async ({
  request,
  baseURL,
}) => {
  const authorize = await signInRedirect(request, "github");

  expect(authorize.origin + authorize.pathname).toBe(
    "https://github.com/login/oauth/authorize",
  );
  expect(authorize.searchParams.get("client_id")).toBe("e2e-fake-github-id");
  expect(authorize.searchParams.get("redirect_uri")).toBe(
    `${baseURL}/api/auth/callback/github`,
  );
  expect(authorize.searchParams.get("scope")).toContain("user:email");
});

test.describe("G8: login por link no e-mail", () => {
  const NEW_EMAIL = "novo.cliente@example.test";
  const MINUTE_MS = 60 * 1000;

  /** Saves a sign-in token the way NextAuth does and returns the raw token that goes in the link. */
  async function createSignInToken(
    email: string,
    expiresInMs = 10 * MINUTE_MS,
  ) {
    const token = randomBytes(32).toString("hex");
    await db.verificationToken.create({
      data: {
        identifier: email,
        token: createHash("sha256")
          .update(`${token}${process.env.NEXTAUTH_SECRET}`)
          .digest("hex"),
        expires: new Date(Date.now() + expiresInMs),
      },
    });
    return token;
  }

  const signInLink = (email: string, token: string) =>
    `/api/auth/callback/email?${new URLSearchParams({ callbackUrl: "/", token, email })}`;

  const sessionUser = async (page: Page) =>
    (await (await page.request.get("/api/auth/session")).json())?.user;

  test.beforeEach(async () => {
    await db.verificationToken.deleteMany({
      where: { identifier: { in: [NEW_EMAIL, TEST_USER.email] } },
    });
    await db.user.deleteMany({ where: { email: NEW_EMAIL } });
  });

  test("pedir o link grava um token e mostra o aviso de e-mail", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill("  Novo.Cliente@Example.TEST ");
    await page.getByRole("button", { name: "Receber link de acesso" }).click();

    await expect(page).toHaveURL("/login/check-email");
    await expect(
      page.getByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeVisible();
    await expect(page.getByText("Novo.Cliente@Example.TEST")).toBeVisible();
    expect(
      await db.verificationToken.count({ where: { identifier: NEW_EMAIL } }),
    ).toBe(1);
  });

  test("o link entra com uma conta nova e só funciona uma vez", async ({
    page,
  }) => {
    const token = await createSignInToken(NEW_EMAIL);

    await page.goto(signInLink(NEW_EMAIL, token));

    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({
      email: NEW_EMAIL,
      role: "USER",
    });
    const user = await db.user.findUniqueOrThrow({
      where: { email: NEW_EMAIL },
    });
    expect(user.emailVerified).not.toBeNull();
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);

    await page.context().clearCookies();
    await page.goto(signInLink(NEW_EMAIL, token));
    await expect(page).toHaveURL(/\/login\/error\?error=Verification/);
    expect(await sessionUser(page)).toBeUndefined();
  });

  test("link vencido é recusado", async ({ page }) => {
    const token = await createSignInToken(NEW_EMAIL, -MINUTE_MS);

    await page.goto(signInLink(NEW_EMAIL, token));

    await expect(page).toHaveURL(/\/login\/error\?error=Verification/);
    expect(await db.user.count({ where: { email: NEW_EMAIL } })).toBe(0);
  });

  test("o e-mail de uma conta existente entra nessa mesma conta", async ({
    page,
  }) => {
    const token = await createSignInToken(TEST_USER.email);

    await page.goto(signInLink(TEST_USER.email, token));

    await expect(page).toHaveURL("/");
    expect(await sessionUser(page)).toMatchObject({ id: TEST_USER.id });
  });
});

test.describe("G0: sessão em JWT", () => {
  const GONE_EMAIL = "conta.apagada@example.test";

  test.beforeEach(async () => {
    await db.user.deleteMany({ where: { email: GONE_EMAIL } });
  });

  test("conta apagada perde a sessão na hora", async ({ page, context }) => {
    const user = await db.user.create({
      data: { name: "Conta Apagada", email: GONE_EMAIL },
    });
    await context.addCookies([await createSessionCookie(user)]);

    const session = async () =>
      (await (await page.request.get("/api/auth/session")).json())?.user;

    expect(await session()).toMatchObject({ id: user.id, email: GONE_EMAIL });

    await db.user.delete({ where: { id: user.id } });

    expect(await session()).toBeUndefined();
  });

  test("nome alterado no banco aparece sem entrar de novo", async ({
    page,
    context,
  }) => {
    const user = await db.user.create({
      data: { name: "Nome Antigo", email: GONE_EMAIL },
    });
    await context.addCookies([await createSessionCookie(user)]);
    await db.user.update({
      where: { id: user.id },
      data: { name: "Nome Novo" },
    });

    const session = await (await page.request.get("/api/auth/session")).json();

    expect(session.user).toMatchObject({ name: "Nome Novo", role: "USER" });
  });
});
