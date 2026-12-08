import type {
  EmailConfig,
  SendVerificationRequestParams,
} from "next-auth/providers/email";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const BREVO_EMAILS_URL = "https://api.brevo.com/v3/smtp/email";

/** A sign-in link is valid for 15 minutes and works once. */
export const MAGIC_LINK_MAX_AGE_SECONDS = 15 * 60;

type SendVerificationRequest = (
  params: Pick<SendVerificationRequestParams, "identifier" | "url">,
) => Promise<void>;

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

/** Subject and bodies of the sign-in e-mail. */
export function buildSignInEmail(url: string) {
  const link = escapeHtml(url);

  return {
    subject: "Seu link de acesso ao FSW Food",
    text: `Use este link para entrar no FSW Food (vale por 15 minutos, uma vez só):\n${url}\n\nSe não foi você que pediu, ignore este e-mail.`,
    html: `<p>Use o botão abaixo para entrar no FSW Food. O link vale por 15 minutos e só pode ser usado uma vez.</p><p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#EA1D2C;color:#fff;border-radius:8px;text-decoration:none">Entrar no FSW Food</a></p><p>Se não foi você que pediu, ignore este e-mail.</p>`,
  };
}

/** Sends the sign-in e-mail through the Resend HTTP API. */
export const createResendSender =
  (
    apiKey: string,
    from: string,
    fetchFn: typeof fetch = fetch,
  ): SendVerificationRequest =>
  async ({ identifier, url }) => {
    const response = await fetchFn(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: identifier, ...buildSignInEmail(url) }),
    });

    if (!response.ok) {
      throw new Error(`Resend refused the e-mail (status ${response.status})`);
    }
  };

/** Splits "Name <email>" into its parts; a bare address has no name. */
export function parseMailbox(mailbox: string) {
  const match = mailbox.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
  return match
    ? { name: match[1] || undefined, email: match[2].trim() }
    : { name: undefined, email: mailbox.trim() };
}

/** Sends the sign-in e-mail through the Brevo HTTP API; the sender must be verified in Brevo. */
export const createBrevoSender =
  (
    apiKey: string,
    from: string,
    fetchFn: typeof fetch = fetch,
  ): SendVerificationRequest =>
  async ({ identifier, url }) => {
    const { subject, html } = buildSignInEmail(url);
    const response = await fetchFn(BREVO_EMAILS_URL, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: parseMailbox(from),
        to: [{ email: identifier }],
        subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      throw new Error(`Brevo refused the e-mail (status ${response.status})`);
    }
  };

/** Development and test sender: prints the link in the server console instead of e-mailing it. */
export const consoleSender: SendVerificationRequest = async ({
  identifier,
  url,
}) => {
  console.info(`[login por e-mail] Link para ${identifier}: ${url}`);
};

/**
 * The "Email" provider without nodemailer. With EMAIL_FROM set it uses Resend (RESEND_API_KEY)
 * or Brevo (BREVO_API_KEY); otherwise the server console when EMAIL_LINKS_IN_CONSOLE is "true",
 * or no provider at all.
 */
export function createEmailProvider(
  env: Record<string, string | undefined> = process.env,
): EmailConfig | null {
  const { RESEND_API_KEY, BREVO_API_KEY, EMAIL_FROM, EMAIL_LINKS_IN_CONSOLE } =
    env;

  const sendVerificationRequest =
    EMAIL_FROM && RESEND_API_KEY
      ? createResendSender(RESEND_API_KEY, EMAIL_FROM)
      : EMAIL_FROM && BREVO_API_KEY
        ? createBrevoSender(BREVO_API_KEY, EMAIL_FROM)
        : EMAIL_LINKS_IN_CONSOLE === "true"
          ? consoleSender
          : null;
  if (!sendVerificationRequest) return null;

  return {
    id: "email",
    type: "email",
    name: "Email",
    server: {},
    from: EMAIL_FROM ?? "FSW Food <no-reply@localhost>",
    maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    sendVerificationRequest,
    options: {},
  };
}
