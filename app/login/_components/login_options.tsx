"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, MailIcon } from "lucide-react";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Button } from "@/app/_components/ui/button";
import { signInSchema, SignInInput } from "@/app/_lib/auth_forms";
import {
  getLoginErrorMessage,
  LOGIN_EMAIL_STORAGE_KEY,
} from "@/app/_lib/login";

interface LoginOptionsProps {
  providers: { id: string; name: string }[];
  canSendEmail: boolean;
  callbackUrl: string;
}

const CODE_SENT_MESSAGE =
  "Enviamos um código de 6 dígitos para o seu e-mail. Digite-o abaixo para terminar de entrar.";

/** OAuth buttons and the e-mail form: sign in with the password (plus the e-mailed code when two-factor is on) or get a sign-in link. */
const LoginOptions = ({
  providers,
  canSendEmail,
  callbackUrl,
}: LoginOptionsProps) => {
  const router = useRouter();
  const [needsCode, setNeedsCode] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [alert, setAlert] = useState<{ text: string; isError: boolean } | null>(
    null,
  );
  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  const signInWithPassword = async ({ email, password, code }: SignInInput) => {
    setIsBusy(true);
    setAlert(null);

    const result = await signIn("credentials", {
      email,
      password,
      ...(code ? { code } : {}),
      redirect: false,
    });

    if (result?.ok && !result.error) {
      window.location.assign(callbackUrl);
      return;
    }
    if (result?.error === "TwoFactorRequired") {
      setNeedsCode(true);
      setAlert({ text: CODE_SENT_MESSAGE, isError: false });
    } else {
      setAlert({ text: getLoginErrorMessage(result?.error), isError: true });
    }
    setIsBusy(false);
  };

  const sendSignInLink = async () => {
    if (!(await trigger("email"))) return;
    const email = getValues("email").trim();
    setIsBusy(true);
    setAlert(null);

    const result = await signIn("email", {
      email,
      callbackUrl,
      redirect: false,
    });

    if (result?.ok && !result.error) {
      sessionStorage.setItem(LOGIN_EMAIL_STORAGE_KEY, email);
      router.push("/login/check-email");
      return;
    }
    setAlert({
      text: getLoginErrorMessage(result?.error ?? "EmailSignin"),
      isError: true,
    });
    setIsBusy(false);
  };

  const resendCode = () =>
    signInWithPassword({ ...getValues(), code: undefined });

  return (
    <div className="flex flex-col gap-4">
      {providers.map(({ id, name }) => (
        <Button
          key={id}
          variant="outline"
          className="h-11 w-full font-semibold"
          onClick={() => signIn(id, { callbackUrl })}
        >
          Entrar com {name}
        </Button>
      ))}

      {providers.length > 0 && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border"></span>
          ou use seu e-mail
          <span className="h-px flex-1 bg-border"></span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(signInWithPassword)}
        className="flex flex-col gap-3"
        noValidate
      >
        <FormField
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          readOnly={needsCode}
          error={errors.email?.message}
          {...register("email")}
        />
        <FormField
          label="Senha"
          type="password"
          autoComplete="current-password"
          readOnly={needsCode}
          error={errors.password?.message}
          labelAction={
            canSendEmail && (
              <Link
                href="/login/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Esqueci minha senha
              </Link>
            )
          }
          {...register("password")}
        />
        {needsCode && (
          <FormField
            label="Código recebido por e-mail"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            error={errors.code?.message}
            {...register("code")}
          />
        )}

        {alert && (
          <FormAlert variant={alert.isError ? "error" : "success"}>
            {alert.text}
          </FormAlert>
        )}

        <Button type="submit" className="h-11 w-full" disabled={isBusy}>
          {isBusy && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
          Entrar
        </Button>

        {needsCode ? (
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            disabled={isBusy}
            onClick={resendCode}
          >
            Enviar outro código
          </Button>
        ) : (
          canSendEmail && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              disabled={isBusy}
              onClick={sendSignInLink}
            >
              <MailIcon className="mr-2 h-4 w-4" />
              Receber link de acesso
            </Button>
          )
        )}
      </form>

      {canSendEmail && (
        <p className="text-center text-sm text-muted-foreground">
          Não tem conta?{" "}
          <Link
            href={`/signup?${new URLSearchParams({ callbackUrl })}`}
            className="font-semibold text-primary hover:underline"
          >
            Criar conta
          </Link>
        </p>
      )}
    </div>
  );
};

export default LoginOptions;
