"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2Icon, MailCheckIcon } from "lucide-react";
import { verifyEmail } from "@/app/_actions/password";
import FormAlert from "@/app/_components/form_alert";
import { Button } from "@/app/_components/ui/button";

interface ConfirmEmailButtonProps {
  token: string;
}

/** Uses the confirmation link and sends the person to the login page. */
const ConfirmEmailButton = ({ token }: ConfirmEmailButtonProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isLinkInvalid, setIsLinkInvalid] = useState(false);

  const confirm = () =>
    startTransition(async () => {
      const result = await verifyEmail(token);
      if (result.ok) {
        router.push("/login?notice=email-verified");
        return;
      }
      setIsLinkInvalid(true);
    });

  if (isLinkInvalid) {
    return (
      <>
        <FormAlert>
          Este link venceu ou já foi usado. Entre com o seu e-mail e senha para
          receber um novo link de confirmação.
        </FormAlert>
        <Button variant="outline" asChild>
          <Link href="/login">Ir para o login</Link>
        </Button>
      </>
    );
  }

  return (
    <Button className="h-11 w-full" disabled={isPending} onClick={confirm}>
      {isPending ? (
        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <MailCheckIcon className="mr-2 h-4 w-4" />
      )}
      Confirmar e-mail
    </Button>
  );
};

export default ConfirmEmailButton;
