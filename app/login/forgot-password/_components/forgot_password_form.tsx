"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { requestPasswordReset } from "@/app/_actions/password";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Button } from "@/app/_components/ui/button";
import { emailSchema, EmailInput } from "@/app/_lib/auth_forms";

/** Asks for the e-mail and always gives the same answer, so it does not reveal which e-mails have an account. */
const ForgotPasswordForm = () => {
  const [result, setResult] = useState<{ ok: boolean } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EmailInput>({ resolver: zodResolver(emailSchema) });

  const onSubmit = async (values: EmailInput) => {
    setResult(await requestPasswordReset(values));
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
      noValidate
    >
      <FormField
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        error={errors.email?.message}
        {...register("email")}
      />

      {result &&
        (result.ok ? (
          <FormAlert variant="success">
            Se houver uma conta com esse e-mail, enviamos um link para criar uma
            nova senha. Ele vale por 30 minutos; confira também o spam.
          </FormAlert>
        ) : (
          <FormAlert>
            Não foi possível enviar o link agora. Tente de novo mais tarde.
          </FormAlert>
        ))}

      <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
        Enviar link
      </Button>
      <Button variant="ghost" asChild>
        <Link href="/login">Voltar para o login</Link>
      </Button>
    </form>
  );
};

export default ForgotPasswordForm;
