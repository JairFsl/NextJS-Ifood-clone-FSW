import {
  accountExistsEmail,
  emailVerificationEmail,
  passwordResetEmail,
  twoFactorCodeEmail,
} from "./emails";
import { issueLinkToken, issueTwoFactorCode } from "./auth_tokens";
import { createMailer } from "./mailer";

/** The app's mailer (Brevo or the console), or null when e-mail is not configured. */
export const appMailer = createMailer();

interface Recipient {
  id: string;
  email: string;
}

const appUrl = (path: string, params: Record<string, string>) => {
  const url = new URL(path, process.env.NEXTAUTH_URL);
  url.search = new URLSearchParams(params).toString();
  return url.toString();
};

/** Each sender returns whether an e-mail went out (false when throttled or without a mailer). */
export async function sendEmailVerification({ id, email }: Recipient) {
  if (!appMailer) return false;
  const token = await issueLinkToken(id, "EMAIL_VERIFICATION");
  if (!token) return false;

  await appMailer({
    to: email,
    ...emailVerificationEmail(appUrl("/login/verify-email", { token })),
  });
  return true;
}

export async function sendPasswordReset(
  { id, email }: Recipient,
  { accountExists = false } = {},
) {
  if (!appMailer) return false;
  const token = await issueLinkToken(id, "PASSWORD_RESET");
  if (!token) return false;

  const url = appUrl("/login/reset-password", { token });
  await appMailer({
    to: email,
    ...(accountExists ? accountExistsEmail(url) : passwordResetEmail(url)),
  });
  return true;
}

export async function sendTwoFactorCode({ id, email }: Recipient) {
  if (!appMailer) return false;
  const code = await issueTwoFactorCode(id);
  if (!code) return false;

  await appMailer({ to: email, ...twoFactorCodeEmail(code) });
  return true;
}
