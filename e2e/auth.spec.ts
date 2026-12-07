import { APIRequestContext, expect, test } from "@playwright/test";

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

test("G2: página de login oferece Google e GitHub", async ({ page }) => {
  await page.goto("/api/auth/signin");

  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign in with GitHub" }),
  ).toBeVisible();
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
