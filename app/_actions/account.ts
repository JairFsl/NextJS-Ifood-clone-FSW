"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/app/_lib/auth";
import {
  changePasswordSchema,
  ChangePasswordInput,
  twoFactorSettingSchema,
  TwoFactorSettingInput,
} from "@/app/_lib/auth_forms";
import { hashPassword } from "@/app/_lib/password";
import { checkCurrentPassword } from "@/app/_lib/password_sign_in";
import { db } from "@/app/_lib/prisma";

type PasswordCheckError = "WRONG_PASSWORD" | "LOCKED";

export type ChangePasswordResult =
  | { ok: true }
  | {
      ok: false;
      error: "UNAUTHENTICATED" | "INVALID_INPUT" | PasswordCheckError;
    };

/**
 * Creates the signed-in user's first password, or changes it after checking the current one.
 * Every open session ends, this one included, so the user signs in again with the new password.
 */
export const changePassword = async (
  input: ChangePasswordInput,
): Promise<ChangePasswordResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const userId = session.user.id;
  const check = await checkCurrentPassword(
    userId,
    parsed.data.currentPassword ?? "",
  );
  if (check === "WRONG_PASSWORD" || check === "LOCKED") {
    return { ok: false, error: check };
  }

  await db.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      passwordChangedAt: new Date(),
      failedSignInCount: 0,
      signInLockedUntil: null,
    },
  });
  return { ok: true };
};

export type SetTwoFactorResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "UNAUTHENTICATED"
        | "INVALID_INPUT"
        | "NO_PASSWORD"
        | PasswordCheckError;
    };

/** Turns the e-mailed sign-in code on or off; needs the user's password. */
export const setTwoFactor = async (
  input: TwoFactorSettingInput,
): Promise<SetTwoFactorResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };

  const parsed = twoFactorSettingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  const userId = session.user.id;
  const check = await checkCurrentPassword(userId, parsed.data.currentPassword);
  if (check !== "OK") return { ok: false, error: check };

  await db.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: parsed.data.enabled },
  });
  revalidatePath("/account");
  return { ok: true };
};
