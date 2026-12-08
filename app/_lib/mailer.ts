const BREVO_EMAILS_URL = "https://api.brevo.com/v3/smtp/email";

export interface MailContent {
  subject: string;
  html: string;
  text: string;
}

export interface MailMessage extends MailContent {
  to: string;
}

export type SendMail = (message: MailMessage) => Promise<void>;

/** Splits "Name <email>" into its parts; a bare address has no name. */
export function parseMailbox(mailbox: string) {
  const match = mailbox.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
  return match
    ? { name: match[1] || undefined, email: match[2].trim() }
    : { name: undefined, email: mailbox.trim() };
}

/** Sends e-mails through the Brevo HTTP API; the sender must be verified in Brevo. */
export const createBrevoMailer =
  (apiKey: string, from: string, fetchFn: typeof fetch = fetch): SendMail =>
  async ({ to, subject, html, text }) => {
    const response = await fetchFn(BREVO_EMAILS_URL, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: parseMailbox(from),
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Brevo refused the e-mail (status ${response.status})`);
    }
  };

/** Development and test mailer: prints the e-mail in the server console instead of sending it. */
export const consoleMailer: SendMail = async ({ to, subject, text }) => {
  console.info(`[e-mail] Para ${to}: ${subject}\n${text}`);
};

/** Brevo when BREVO_API_KEY and EMAIL_FROM are set, the console when EMAIL_LINKS_IN_CONSOLE is "true", otherwise none. */
export function createMailer(
  env: Record<string, string | undefined> = process.env,
): SendMail | null {
  const { BREVO_API_KEY, EMAIL_FROM, EMAIL_LINKS_IN_CONSOLE } = env;

  if (EMAIL_FROM && BREVO_API_KEY) {
    return createBrevoMailer(BREVO_API_KEY, EMAIL_FROM);
  }
  return EMAIL_LINKS_IN_CONSOLE === "true" ? consoleMailer : null;
}
