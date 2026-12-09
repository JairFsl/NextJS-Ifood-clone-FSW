import { sendEmailVerification, sendTwoFactorCode } from "./account_emails";
import { signInSchema } from "./auth_forms";
import { consumeTwoFactorCode } from "./auth_tokens";
import { getDummyPasswordHash, verifyPassword } from "./password";
import { db } from "./prisma";

export const MAX_FAILED_SIGN_INS = 5;
export const SIGN_IN_LOCK_MS = 15 * 60 * 1000;

export const PASSWORD_SIGN_IN_ERRORS = {
  emailNotVerified: "EmailNotVerified",
  locked: "AccountLocked",
  codeRequired: "TwoFactorRequired",
  codeInvalid: "TwoFactorInvalid",
} as const;

/** Counts a wrong password and locks password sign-in when the limit is reached. */
async function recordFailedSignIn(userId: string, failedCount: number) {
  const isLocked = failedCount + 1 >= MAX_FAILED_SIGN_INS;
  await db.user.update({
    where: { id: userId },
    data: isLocked
      ? {
          failedSignInCount: 0,
          signInLockedUntil: new Date(Date.now() + SIGN_IN_LOCK_MS),
        }
      : { failedSignInCount: { increment: 1 } },
  });
}

const isLocked = (lockedUntil: Date | null) =>
  lockedUntil !== null && lockedUntil.getTime() > Date.now();

/** Checks the signed-in user's password with the same lock as the login. */
export async function checkCurrentPassword(userId: string, password: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      passwordHash: true,
      failedSignInCount: true,
      signInLockedUntil: true,
    },
  });
  if (!user.passwordHash) return "NO_PASSWORD";
  if (isLocked(user.signInLockedUntil)) return "LOCKED";

  if (await verifyPassword(password, user.passwordHash)) return "OK";
  await recordFailedSignIn(userId, user.failedSignInCount);
  return "WRONG_PASSWORD";
}

export async function authorizeWithPassword(credentials: unknown) {
  const parsed = signInSchema.safeParse(credentials);
  if (!parsed.success) return null;
  const { email, password, code } = parsed.data;

  const user = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      emailVerified: true,
      passwordHash: true,
      twoFactorEnabled: true,
      failedSignInCount: true,
      signInLockedUntil: true,
    },
  });

  if (user && isLocked(user.signInLockedUntil)) {
    throw new Error(PASSWORD_SIGN_IN_ERRORS.locked);
  }

  const isPasswordRight = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyPasswordHash()),
  );
  if (!user?.email || !user.passwordHash || !isPasswordRight) {
    if (user?.passwordHash)
      await recordFailedSignIn(user.id, user.failedSignInCount);
    return null;
  }

  const recipient = { id: user.id, email: user.email };

  if (!user.emailVerified) {
    await sendEmailVerification(recipient);
    throw new Error(PASSWORD_SIGN_IN_ERRORS.emailNotVerified);
  }

  if (user.twoFactorEnabled) {
    if (!code) {
      await sendTwoFactorCode(recipient);
      throw new Error(PASSWORD_SIGN_IN_ERRORS.codeRequired);
    }
    if (!(await consumeTwoFactorCode(user.id, code))) {
      throw new Error(PASSWORD_SIGN_IN_ERRORS.codeInvalid);
    }
  }

  if (user.failedSignInCount > 0 || user.signInLockedUntil) {
    await db.user.update({
      where: { id: user.id },
      data: { failedSignInCount: 0, signInLockedUntil: null },
    });
  }

  const { id, name, image, role } = user;
  return { id, name, email: user.email, image, role };
}
