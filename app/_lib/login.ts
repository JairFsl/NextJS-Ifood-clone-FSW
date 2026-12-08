/** Where the login form keeps the address it sent a link to, for the "check your e-mail" page. */
export const LOGIN_EMAIL_STORAGE_KEY = "fsw-ifood:login-email";

/** Messages for the error codes NextAuth sends to the sign-in and error pages. */
export const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  Verification:
    "Este link de acesso expirou ou já foi usado. Peça um novo link para entrar.",
  OAuthAccountNotLinked:
    "Este e-mail já está ligado a outra forma de login. Entre pelo mesmo provedor que você usou da primeira vez.",
  AccessDenied: "O acesso foi negado. Tente outra forma de login.",
  EmailSignin:
    "Não foi possível enviar o link de acesso. Confira o e-mail e tente de novo.",
  Configuration:
    "O login está com um problema de configuração. Tente novamente mais tarde.",
};

const DEFAULT_LOGIN_ERROR = "Não foi possível entrar. Tente novamente.";

export const getLoginErrorMessage = (code: unknown) =>
  typeof code === "string" && Object.hasOwn(LOGIN_ERROR_MESSAGES, code)
    ? LOGIN_ERROR_MESSAGES[code]
    : DEFAULT_LOGIN_ERROR;

/**
 * Keeps a callback URL only if it stays in this app (a path, or a full URL on `origin`),
 * so the login page cannot be used to send people to another site.
 */
export function getSafeCallbackPath(value: unknown, origin: string) {
  if (typeof value !== "string" || !value) return "/";

  try {
    const url = new URL(value, origin);
    return url.origin === origin ? `${url.pathname}${url.search}` : "/";
  } catch {
    return "/";
  }
}
