import { Metadata } from "next";
import AuthPage from "@/app/_components/auth_page";
import FormAlert from "@/app/_components/form_alert";
import ConfirmEmailButton from "./_components/confirm_email_button";

export const metadata: Metadata = {
  title: "Confirmar e-mail",
  robots: { index: false },
  referrer: "no-referrer",
};

interface VerifyEmailPageProps {
  searchParams: { token?: string | string[] };
}

/** Confirms only on a click: some e-mail apps open links on their own, and that must not use the link up. */
const VerifyEmailPage = ({ searchParams }: VerifyEmailPageProps) => {
  const token =
    typeof searchParams.token === "string" ? searchParams.token : "";

  return (
    <AuthPage
      title="Confirmar e-mail"
      description="Confirme o seu e-mail para começar a entrar com a sua senha."
    >
      {token ? (
        <ConfirmEmailButton token={token} />
      ) : (
        <FormAlert>
          Este link está incompleto. Entre com o seu e-mail e senha para receber
          um novo link de confirmação.
        </FormAlert>
      )}
    </AuthPage>
  );
};

export default VerifyEmailPage;
