"use server";

import { Prisma } from "@prisma/client";
import {
  appMailer,
  sendEmailVerification,
  sendPasswordReset,
} from "@/app/_lib/account_emails";
import {
  emailSchema,
  EmailInput,
  resetPasswordSchema,
  ResetPasswordInput,
  signUpSchema,
  SignUpInput,
} from "@/app/_lib/auth_forms";
import { consumeLinkToken } from "@/app/_lib/auth_tokens";
import { hashPassword } from "@/app/_lib/password";
import { db } from "@/app/_lib/prisma";

type Result<Error extends string> = { ok: true } | { ok: false; error: Error };

const findUserByEmail = (email: string) =>
  db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true, passwordHash: true, emailVerified: true },
  });

/**
 * Creates an account with a password and e-mails the confirmation link. The answer is the same
 * whether the e-mail is new or not: an existing account gets an e-mail about it instead.
 */
export const signUp = async (
  input: SignUpInput,
): Promise<Result<"INVALID_INPUT" | "UNAVAILABLE">> => {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  if (!appMailer) return { ok: false, error: "UNAVAILABLE" };

  const { name, email, password } = parsed.data;
  const [passwordHash, existing] = await Promise.all([
    hashPassword(password),
    findUserByEmail(email),
  ]);

  if (existing?.email) {
    const recipient = { id: existing.id, email: existing.email };
    await (existing.passwordHash && !existing.emailVerified
      ? sendEmailVerification(recipient)
      : sendPasswordReset(recipient, { accountExists: true }));
    return { ok: true };
  }

  try {
    const user = await db.user.create({
      data: { name, email, passwordHash },
      select: { id: true },
    });
    await sendEmailVerification({ id: user.id, email });
  } catch (error) {
    const isDuplicate =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002";
    if (!isDuplicate) throw error;
  }
  return { ok: true };
};

/** Confirms the e-mail of the account the link was sent to. */
export const verifyEmail = async (
  token: string,
): Promise<Result<"INVALID_TOKEN">> => {
  if (typeof token !== "string" || !token)
    return { ok: false, error: "INVALID_TOKEN" };

  const userId = await consumeLinkToken(token, "EMAIL_VERIFICATION");
  if (!userId) return { ok: false, error: "INVALID_TOKEN" };

  await db.user.update({
    where: { id: userId },
    data: { emailVerified: new Date() },
  });
  return { ok: true };
};

/** E-mails a link to create a new password; answers the same whether the account exists or not. */
export const requestPasswordReset = async (
  input: EmailInput,
): Promise<Result<"INVALID_INPUT" | "UNAVAILABLE">> => {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  if (!appMailer) return { ok: false, error: "UNAVAILABLE" };

  const user = await findUserByEmail(parsed.data.email);
  if (user?.email) await sendPasswordReset({ id: user.id, email: user.email });
  return { ok: true };
};

/**
 * Sets the password of the account the reset link was sent to. Opening the link proves the
 * e-mail, so it is confirmed too; the lock is lifted and every open session ends.
 */
export const resetPassword = async (
  input: ResetPasswordInput,
): Promise<Result<"INVALID_INPUT" | "INVALID_TOKEN">> => {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const userId = await consumeLinkToken(parsed.data.token, "PASSWORD_RESET");
  if (!userId) return { ok: false, error: "INVALID_TOKEN" };

  const now = new Date();
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { emailVerified: true },
  });
  await db.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      passwordChangedAt: now,
      emailVerified: user.emailVerified ?? now,
      failedSignInCount: 0,
      signInLockedUntil: null,
    },
  });
  return { ok: true };
};
