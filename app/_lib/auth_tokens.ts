import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { AuthTokenType } from "@prisma/client";
import { MAGIC_LINK_MAX_AGE_SECONDS } from "./email_sign_in";
import { db } from "./prisma";

const MINUTE_MS = 60 * 1000;

export const EMAIL_INTERVAL_MS = MINUTE_MS;

export const TOKEN_LIFETIME_MS: Record<AuthTokenType, number> = {
  EMAIL_VERIFICATION: 24 * 60 * MINUTE_MS,
  PASSWORD_RESET: 30 * MINUTE_MS,
  TWO_FACTOR: 10 * MINUTE_MS,
};

export const MAX_TWO_FACTOR_ATTEMPTS = 5;

/** Keyed hash: the only form in which links and codes are stored. */
export const hashAuthToken = (value: string) =>
  createHmac("sha256", process.env.NEXTAUTH_SECRET!)
    .update(value)
    .digest("hex");

const twoFactorValue = (userId: string, code: string) => `${userId}:${code}`;

/** Saves a new token of `type` and returns its value, or null when one was issued less than a minute ago. */
async function issueToken(
  userId: string,
  type: AuthTokenType,
  value: string,
  hashedValue: string,
) {
  const now = Date.now();
  const recent = await db.authToken.findFirst({
    where: {
      userId,
      type,
      createdAt: { gt: new Date(now - EMAIL_INTERVAL_MS) },
    },
    select: { id: true },
  });
  if (recent) return null;

  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, type } }),
    db.authToken.create({
      data: {
        userId,
        type,
        tokenHash: hashedValue,
        expires: new Date(now + TOKEN_LIFETIME_MS[type]),
      },
    }),
  ]);
  return value;
}

export function issueLinkToken(
  userId: string,
  type: Exclude<AuthTokenType, "TWO_FACTOR">,
) {
  const value = randomBytes(32).toString("hex");
  return issueToken(userId, type, value, hashAuthToken(value));
}

export function issueTwoFactorCode(userId: string) {
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  return issueToken(
    userId,
    "TWO_FACTOR",
    code,
    hashAuthToken(twoFactorValue(userId, code)),
  );
}

/** Uses up a link token and returns its user id, or null when it is unknown, of another type or expired. */
export async function consumeLinkToken(
  value: string,
  type: Exclude<AuthTokenType, "TWO_FACTOR">,
) {
  const token = await db.authToken.findUnique({
    where: { tokenHash: hashAuthToken(value) },
  });
  if (!token || token.type !== type) return null;

  const { count } = await db.authToken.deleteMany({ where: { id: token.id } });
  return count === 1 && token.expires.getTime() > Date.now()
    ? token.userId
    : null;
}

export async function consumeTwoFactorCode(userId: string, code: string) {
  const token = await db.authToken.findFirst({
    where: { userId, type: "TWO_FACTOR" },
  });
  if (!token || token.expires.getTime() <= Date.now()) return false;

  if (token.tokenHash === hashAuthToken(twoFactorValue(userId, code))) {
    await db.authToken.delete({ where: { id: token.id } });
    return true;
  }

  await (token.attempts + 1 >= MAX_TWO_FACTOR_ATTEMPTS
    ? db.authToken.delete({ where: { id: token.id } })
    : db.authToken.update({
        where: { id: token.id },
        data: { attempts: { increment: 1 } },
      }));
  return false;
}

export async function canSendSignInLink(identifier: string, token: string) {
  const ownHash = createHash("sha256")
    .update(`${token}${process.env.NEXTAUTH_SECRET}`)
    .digest("hex");
  const recentExpiry =
    Date.now() + MAGIC_LINK_MAX_AGE_SECONDS * 1000 - EMAIL_INTERVAL_MS;

  const recent = await db.verificationToken.findFirst({
    where: {
      identifier,
      token: { not: ownHash },
      expires: { gt: new Date(recentExpiry) },
    },
    select: { token: true },
  });
  return !recent;
}
