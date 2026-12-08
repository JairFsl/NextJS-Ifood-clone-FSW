/** Where the login form keeps the address it sent a link to, for the "check your e-mail" page. */
export const LOGIN_EMAIL_STORAGE_KEY = "fsw-ifood:login-email";

/** Messages for the error codes NextAuth and the password sign-in send to the sign-in and error pages. */
export const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  Verification:
    "Este link de acesso expirou ou já foi usado. Peça um novo link para entrar.",
  OAuthAccountNotLinked:
    "Este e-mail já está ligado a outra forma de login. Entre pelo mesmo provedor que você usou da primeira vez.",
  AccessDenied: "O acesso foi negado. Tente outra forma de login.",
  EmailSignin:
    "Não foi possível enviar o link de acesso. Confira o e-mail ou espere um minuto e tente de novo.",
  Configuration:
    "O login está com um problema de configuração. Tente novamente mais tarde.",
  CredentialsSignin: "E-mail ou senha incorretos.",
  EmailNotVerified:
    "Confirme seu e-mail antes de entrar: use o link de confirmação que enviamos (confira também o spam).",
  AccountLocked:
    "Muitas tentativas com a senha errada. Espere 15 minutos ou entre com um link de acesso por e-mail.",
  TwoFactorInvalid:
    "Código incorreto ou vencido. Confira o e-mail ou peça um novo código.",
};

/** Messages for the error codes of the account settings actions. */
export const ACCOUNT_ERROR_MESSAGES = {
  UNAUTHENTICATED: "Sua sessão terminou. Entre de novo para continuar.",
  INVALID_INPUT: "Confira os dados e tente de novo.",
  WRONG_PASSWORD: "Senha incorreta.",
  LOCKED:
    "Muitas tentativas com a senha errada. Espere 15 minutos e tente de novo.",
  NO_PASSWORD: "Crie uma senha antes de ligar a verificação em duas etapas.",
} as const;

/** Messages the login page shows after the account pages send people back to it (`?notice=`). */
export const LOGIN_NOTICES: Record<string, string> = {
  "email-verified": "E-mail confirmado. Agora é só entrar com a sua senha.",
  "password-reset": "Senha criada. Entre com a nova senha.",
  "password-changed": "Senha alterada. Entre de novo com a nova senha.",
};

export const getLoginNotice = (code: unknown) =>
  typeof code === "string" && Object.hasOwn(LOGIN_NOTICES, code)
    ? LOGIN_NOTICES[code]
    : null;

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
