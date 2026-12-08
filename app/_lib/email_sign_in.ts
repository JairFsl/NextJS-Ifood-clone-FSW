import type {
  EmailConfig,
  SendVerificationRequestParams,
} from "next-auth/providers/email";
import { signInLinkEmail } from "./emails";
import { SendMail } from "./mailer";

/** A sign-in link is valid for 15 minutes and works once. */
export const MAGIC_LINK_MAX_AGE_SECONDS = 15 * 60;

/** Whether a new link may go to this address now; `token` is the link being sent. */
export type CanSendSignInLink = (
  identifier: string,
  token: string,
) => Promise<boolean>;

/**
 * The "Email" provider without nodemailer: sends the link through `sendMail`,
 * or is off (null) without a mailer. When `canSend` refuses, NextAuth shows the EmailSignin error.
 */
export function createEmailProvider(
  sendMail: SendMail | null,
  from = process.env.EMAIL_FROM,
  canSend: CanSendSignInLink = async () => true,
): EmailConfig | null {
  if (!sendMail) return null;

  const sendVerificationRequest = async ({
    identifier,
    url,
    token,
  }: Pick<SendVerificationRequestParams, "identifier" | "url" | "token">) => {
    if (!(await canSend(identifier, token))) {
      throw new Error(
        "A sign-in link was sent to this address less than a minute ago",
      );
    }
    await sendMail({ to: identifier, ...signInLinkEmail(url) });
  };

  return {
    id: "email",
    type: "email",
    name: "Email",
    server: {},
    from: from ?? "FSW Food <no-reply@localhost>",
    maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    sendVerificationRequest,
    options: {},
  };
}
