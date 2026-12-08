import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Informe um e-mail válido." }));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    error: `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
  })
  .max(PASSWORD_MAX_LENGTH, {
    error: `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`,
  });

const currentPassword = z
  .string()
  .min(1, { error: "Informe a senha." })
  .max(PASSWORD_MAX_LENGTH, { error: "Senha incorreta." });

export const twoFactorCode = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { error: "O código tem 6 dígitos." });

const passwordsMatch = <
  Schema extends z.ZodType<{ password: string; confirmPassword: string }>,
>(
  schema: Schema,
) =>
  schema.refine((data) => data.password === data.confirmPassword, {
    error: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email,
  password: currentPassword,
  code: twoFactorCode.optional(),
});

export const signUpSchema = passwordsMatch(
  z.object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Informe seu nome." })
      .max(80, { error: "O nome pode ter no máximo 80 caracteres." }),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  }),
);

export const emailSchema = z.object({ email });

export const resetPasswordSchema = passwordsMatch(
  z.object({
    token: z.string().min(1).max(200),
    password: newPassword,
    confirmPassword: z.string(),
  }),
);

export const changePasswordSchema = passwordsMatch(
  z.object({
    currentPassword: z.string().max(PASSWORD_MAX_LENGTH).optional(),
    password: newPassword,
    confirmPassword: z.string(),
  }),
);

export const twoFactorSettingSchema = z.object({
  enabled: z.boolean(),
  currentPassword,
});

export type SignInInput = z.input<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type EmailInput = z.input<typeof emailSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type TwoFactorSettingInput = z.input<typeof twoFactorSettingSchema>;
