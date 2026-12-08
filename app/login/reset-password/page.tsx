import { Metadata } from "next";
import Link from "next/link";
import AuthPage from "@/app/_components/auth_page";
import FormAlert from "@/app/_components/form_alert";
import { Button } from "@/app/_components/ui/button";
import ResetPasswordForm from "./_components/reset_password_form";

export const metadata: Metadata = {
  title: "Criar nova senha",
  robots: { index: false },
  referrer: "no-referrer",
};

interface ResetPasswordPageProps {
  searchParams: { token?: string | string[] };
}

const ResetPasswordPage = ({ searchParams }: ResetPasswordPageProps) => {
  const token =
    typeof searchParams.token === "string" ? searchParams.token : "";

  return (
    <AuthPage
      title="Criar nova senha"
      description="Escolha uma senha com pelo menos 8 caracteres. Depois disso, todas as sessões abertas são encerradas e você entra de novo."
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <>
          <FormAlert>Este link está incompleto. Peça um novo link.</FormAlert>
          <Button variant="outline" asChild>
            <Link href="/login/forgot-password">Pedir um novo link</Link>
          </Button>
        </>
      )}
    </AuthPage>
  );
};

export default ResetPasswordPage;
