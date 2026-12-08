"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { signOut } from "next-auth/react";
import { useForm } from "react-hook-form";
import { changePassword } from "@/app/_actions/account";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Button } from "@/app/_components/ui/button";
import {
  changePasswordSchema,
  ChangePasswordInput,
} from "@/app/_lib/auth_forms";
import { ACCOUNT_ERROR_MESSAGES } from "@/app/_lib/login";

interface ChangePasswordFormProps {
  hasPassword: boolean;
}

/** Creates or changes the password; on success the user is signed out to enter again with it. */
const ChangePasswordForm = ({ hasPassword }: ChangePasswordFormProps) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = async (values: ChangePasswordInput) => {
    setErrorMessage(null);
    const result = await changePassword(values);

    if (result.ok) {
      setIsSigningOut(true);
      await signOut({ callbackUrl: "/login?notice=password-changed" });
      return;
    }
    setErrorMessage(ACCOUNT_ERROR_MESSAGES[result.error]);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
      noValidate
    >
      {hasPassword && (
        <FormField
          label="Senha atual"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
      )}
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

      {errorMessage && <FormAlert>{errorMessage}</FormAlert>}

      <Button
        type="submit"
        className="w-full sm:w-fit"
        disabled={isSubmitting || isSigningOut}
      >
        {isSubmitting && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
        {hasPassword ? "Alterar senha" : "Criar senha"}
      </Button>
    </form>
  );
};

export default ChangePasswordForm;
