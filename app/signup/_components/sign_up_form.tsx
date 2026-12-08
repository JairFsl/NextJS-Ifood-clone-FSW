"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, MailCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { signUp } from "@/app/_actions/password";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Button } from "@/app/_components/ui/button";
import { signUpSchema, SignUpInput } from "@/app/_lib/auth_forms";

interface SignUpFormProps {
  callbackUrl: string;
}

/** Name, e-mail and password; on success it tells the person to confirm the e-mail. */
const SignUpForm = ({ callbackUrl }: SignUpFormProps) => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  const loginHref = `/login?${new URLSearchParams({ callbackUrl })}`;

  const onSubmit = async (values: SignUpInput) => {
    setErrorMessage(null);
    const result = await signUp(values);

    if (result.ok) {
      setSentTo(values.email);
      return;
    }
    setErrorMessage(
      result.error === "UNAVAILABLE"
        ? "O cadastro com senha está indisponível no momento. Entre com o Google."
        : "Confira os dados e tente de novo.",
    );
  };

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <MailCheckIcon size={56} className="text-primary" />
        <h2 className="text-xl font-bold">Confira seu e-mail</h2>
        <p className="text-sm text-muted-foreground">
          Enviamos um link de confirmação para{" "}
          <strong className="text-foreground">{sentTo}</strong>. Ele vale por 24
          horas. Depois de confirmar, é só entrar com a sua senha.
        </p>
        <p className="text-sm text-muted-foreground">
          Não chegou? Confira a caixa de spam.
        </p>
        <Button variant="outline" asChild>
          <Link href={loginHref}>Ir para o login</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
      noValidate
    >
      <FormField
        label="Nome"
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
      <FormField
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <FormField
        label="Senha"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <FormField
        label="Confirme a senha"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      {errorMessage && <FormAlert>{errorMessage}</FormAlert>}

      <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
        Criar conta
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-primary hover:underline"
        >
          Entrar
        </Link>
      </p>
    </form>
  );
};

export default SignUpForm;
