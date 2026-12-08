import { createHmac, randomBytes } from "node:crypto";
import { AuthTokenType } from "@prisma/client";
import { Page } from "@playwright/test";
import { hashPassword } from "../../app/_lib/password";
import { db } from "./db";

export const PASSWORD = "senha-de-teste-1";
const MINUTE_MS = 60 * 1000;

/** Same keyed hash the app stores for links and codes. */
const hashAuthToken = (value: string) =>
  createHmac("sha256", process.env.NEXTAUTH_SECRET!)
    .update(value)
    .digest("hex");

/** A fresh account that signs in with PASSWORD (any older one with this e-mail is removed). */
export async function createPasswordUser(
  email: string,
  { verified = true, twoFactor = false } = {},
) {
  await db.user.deleteMany({ where: { email } });
  return db.user.create({
    data: {
      name: "Cliente Senha",
      email,
      passwordHash: await hashPassword(PASSWORD),
      emailVerified: verified ? new Date() : null,
      twoFactorEnabled: twoFactor,
    },
  });
}

/** Replaces the user's token of `type` with one whose raw value the test knows. */
export async function createLinkToken(
  userId: string,
  type: Exclude<AuthTokenType, "TWO_FACTOR">,
  expiresInMs = 10 * MINUTE_MS,
) {
  const token = randomBytes(32).toString("hex");
  await db.authToken.deleteMany({ where: { userId, type } });
  await db.authToken.create({
    data: {
      userId,
      type,
      tokenHash: hashAuthToken(token),
      expires: new Date(Date.now() + expiresInMs),
    },
  });
  return token;
}

/** Replaces the user's sign-in code with `code`. */
export async function setTwoFactorCode(
  userId: string,
  code: string,
  expiresInMs = 10 * MINUTE_MS,
) {
  await db.authToken.deleteMany({ where: { userId, type: "TWO_FACTOR" } });
  await db.authToken.create({
    data: {
      userId,
      type: "TWO_FACTOR",
      tokenHash: hashAuthToken(`${userId}:${code}`),
      expires: new Date(Date.now() + expiresInMs),
    },
  });
}

/** Fills the login form and presses "Entrar". */
export async function submitPasswordLogin(
  page: Page,
  email: string,
  password = PASSWORD,
) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

export const sessionUser = async (page: Page) =>
  (await (await page.request.get("/api/auth/session")).json())?.user;

/** Session tokens carry whole seconds: waiting over one makes a token issued before this older than what follows. */
export const waitForNextSecond = (page: Page) => page.waitForTimeout(1100);
