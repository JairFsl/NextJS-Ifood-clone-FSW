import { Metadata } from "next";
import Link from "next/link";
import { MailCheckIcon } from "lucide-react";
import Header from "@/app/_components/header";
import { Button } from "@/app/_components/ui/button";
import { MAGIC_LINK_MAX_AGE_SECONDS } from "@/app/_lib/email_sign_in";
import SentEmailAddress from "./_components/sent_email_address";

export const metadata: Metadata = { title: "Confira seu e-mail" };

const LINK_MINUTES = MAGIC_LINK_MAX_AGE_SECONDS / 60;

const CheckEmailPage = () => (
  <>
    <Header />
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-5 py-16 text-center">
      <MailCheckIcon size={56} className="text-primary" />
      <h1 className="text-2xl font-bold">Confira seu e-mail</h1>
      <p className="text-sm text-muted-foreground">
        Enviamos um link de acesso <SentEmailAddress />. Ele vale por{" "}
        {LINK_MINUTES} minutos e só pode ser usado uma vez.
      </p>
      <p className="text-sm text-muted-foreground">
        Não chegou? Confira a caixa de spam ou peça um novo link.
      </p>
      <Button variant="outline" asChild>
        <Link href="/login">Pedir outro link</Link>
      </Button>
    </div>
  </>
);

export default CheckEmailPage;
