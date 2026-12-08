import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import AuthPage from "@/app/_components/auth_page";
import FormAlert from "@/app/_components/form_alert";
import { appMailer } from "@/app/_lib/account_emails";
import { APP_ORIGIN, authOptions } from "@/app/_lib/auth";
import { getSafeCallbackPath } from "@/app/_lib/login";
import SignUpForm from "./_components/sign_up_form";

export const metadata: Metadata = { title: "Criar conta" };

interface SignUpPageProps {
  searchParams: { callbackUrl?: string | string[] };
}

const SignUpPage = async ({ searchParams }: SignUpPageProps) => {
  const callbackUrl = getSafeCallbackPath(searchParams.callbackUrl, APP_ORIGIN);
  const session = await getServerSession(authOptions);
  if (session?.user) redirect(callbackUrl);

  return (
    <AuthPage
      title="Criar conta"
      description="Cadastre-se com e-mail e senha. Você confirma o e-mail antes do primeiro login."
    >
      {appMailer ? (
        <SignUpForm callbackUrl={callbackUrl} />
      ) : (
        <FormAlert>
          O cadastro com senha está indisponível no momento. Entre com o Google.
        </FormAlert>
      )}
    </AuthPage>
  );
};

export default SignUpPage;
