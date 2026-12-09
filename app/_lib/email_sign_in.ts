import type {
  EmailConfig,
  SendVerificationRequestParams,
} from "next-auth/providers/email";
import { signInLinkEmail } from "./emails";
import { SendMail } from "./mailer";

export const MAGIC_LINK_MAX_AGE_SECONDS = 15 * 60;

export type CanSendSignInLink = (
  identifier: string,
  token: string,
) => Promise<boolean>;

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
