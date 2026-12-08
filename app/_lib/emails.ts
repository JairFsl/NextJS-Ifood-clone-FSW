import type { MailContent } from "./mailer";

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

const IGNORE_NOTE = "Se não foi você que pediu, ignore este e-mail.";

interface EmailParts {
  subject: string;
  intro: string;
  action?: { label: string; url: string };
  highlight?: string;
}

/** Builds the HTML and plain-text bodies with the same content: an intro, an optional button or code, and the closing note. */
function buildEmail({
  subject,
  intro,
  action,
  highlight,
}: EmailParts): MailContent {
  const htmlParts = [`<p>${escapeHtml(intro)}</p>`];
  const textParts = [intro];

  if (action) {
    htmlParts.push(
      `<p><a href="${escapeHtml(action.url)}" style="display:inline-block;padding:12px 20px;background:#EA1D2C;color:#fff;border-radius:8px;text-decoration:none">${escapeHtml(action.label)}</a></p>`,
    );
    textParts.push(`${action.label}: ${action.url}`);
  }
  if (highlight) {
    htmlParts.push(
      `<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${escapeHtml(highlight)}</p>`,
    );
    textParts.push(highlight);
  }

  htmlParts.push(`<p>${IGNORE_NOTE}</p>`);
  textParts.push(IGNORE_NOTE);

  return { subject, html: htmlParts.join(""), text: textParts.join("\n\n") };
}

export const signInLinkEmail = (url: string) =>
  buildEmail({
    subject: "Seu link de acesso ao FSW Food",
    intro:
      "Use o botão abaixo para entrar no FSW Food. O link vale por 15 minutos e só pode ser usado uma vez.",
    action: { label: "Entrar no FSW Food", url },
  });

export const emailVerificationEmail = (url: string) =>
  buildEmail({
    subject: "Confirme seu e-mail no FSW Food",
    intro:
      "Falta pouco para usar sua conta do FSW Food. Confirme seu e-mail pelo botão abaixo; o link vale por 24 horas.",
    action: { label: "Confirmar e-mail", url },
  });

export const passwordResetEmail = (url: string) =>
  buildEmail({
    subject: "Crie uma nova senha no FSW Food",
    intro:
      "Recebemos um pedido para criar uma nova senha na sua conta do FSW Food. O link vale por 30 minutos e só pode ser usado uma vez.",
    action: { label: "Criar nova senha", url },
  });

export const accountExistsEmail = (resetUrl: string) =>
  buildEmail({
    subject: "Você já tem uma conta no FSW Food",
    intro:
      "Alguém tentou criar uma conta com este e-mail, mas ele já está cadastrado. Entre com o Google, com um link de acesso ou com a sua senha. Se ainda não tem senha ou esqueceu, crie uma pelo botão abaixo (vale por 30 minutos).",
    action: { label: "Criar nova senha", url: resetUrl },
  });

export const twoFactorCodeEmail = (code: string) =>
  buildEmail({
    subject: `${code} é o seu código de acesso ao FSW Food`,
    intro:
      "Use o código abaixo para terminar de entrar no FSW Food. Ele vale por 10 minutos.",
    highlight: code,
  });
