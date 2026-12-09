"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, ShieldCheckIcon, ShieldOffIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { setTwoFactor } from "@/app/_actions/account";
import FormAlert from "@/app/_components/form_alert";
import FormField from "@/app/_components/form_field";
import { Badge } from "@/app/_components/ui/badge";
import { Button } from "@/app/_components/ui/button";
import {
  twoFactorSettingSchema,
  TwoFactorSettingInput,
} from "@/app/_lib/auth_forms";
import { ACCOUNT_ERROR_MESSAGES } from "@/app/_lib/login";

interface TwoFactorFormProps {
  isEnabled: boolean;
}

/** Shows whether the e-mailed code is on and switches it after the password is confirmed. */
const TwoFactorForm = ({ isEnabled }: TwoFactorFormProps) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TwoFactorSettingInput>({
    resolver: zodResolver(twoFactorSettingSchema),
    values: { enabled: !isEnabled, currentPassword: "" },
  });

  const onSubmit = async (values: TwoFactorSettingInput) => {
    setErrorMessage(null);
    const result = await setTwoFactor(values);
    if (!result.ok) setErrorMessage(ACCOUNT_ERROR_MESSAGES[result.error]);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
      noValidate
    >
      <div className="flex items-center gap-2 text-sm">
        Situação:
        {isEnabled ? (
          <Badge className="gap-1 bg-green-600 hover:bg-green-600">
            <ShieldCheckIcon size={14} />
            Ativada
          </Badge>
        ) : (
          <Badge variant="secondary" className="gap-1">
            <ShieldOffIcon size={14} />
            Desativada
          </Badge>
        )}
      </div>
      <FormField
        label="Confirme sua senha"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />

      {errorMessage && <FormAlert>{errorMessage}</FormAlert>}

      <Button
        type="submit"
        variant={isEnabled ? "outline" : "default"}
        className="w-full sm:w-fit"
        disabled={isSubmitting}
      >
        {isSubmitting && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
        {isEnabled ? "Desativar verificação" : "Ativar verificação"}
      </Button>
    </form>
  );
};

export default TwoFactorForm;
