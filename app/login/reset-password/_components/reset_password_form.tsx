"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { resetPassword } from "@/app/_actions/password";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Button } from "@/app/_components/ui/button";
import { resetPasswordSchema, ResetPasswordInput } from "@/app/_lib/auth_forms";

interface ResetPasswordFormProps {
  token: string;
}

/** New password twice; on success it goes to the login page with a notice. */
const ResetPasswordForm = ({ token }: ResetPasswordFormProps) => {
  const router = useRouter();
  const [isLinkInvalid, setIsLinkInvalid] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    const result = await resetPassword(values);
    if (result.ok) {
      router.push("/login?notice=password-reset");
      return;
    }
    setIsLinkInvalid(true);
  };

  if (isLinkInvalid) {
    return (
      <>
        <FormAlert>
          Este link venceu ou já foi usado. Peça um novo link para criar a
          senha.
        </FormAlert>
        <Button variant="outline" asChild>
          <Link href="/login/forgot-password">Pedir um novo link</Link>
        </Button>
      </>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
      noValidate
    >
      <input type="hidden" {...register("token")} />
      <FormField
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <FormField
        label="Confirme a nova senha"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button
        type="submit"
        className="h-11 w-full"
        disabled={isSubmitting || isSubmitSuccessful}
      >
        {isSubmitting && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
        Salvar nova senha
      </Button>
    </form>
  );
};

export default ResetPasswordForm;
