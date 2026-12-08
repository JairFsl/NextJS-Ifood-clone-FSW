import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import FormAlert from "@/app/_components/form_alert";
import AuthPage from "@/app/_components/auth_page";
import { APP_ORIGIN, authOptions } from "@/app/_lib/auth";
import {
  getLoginErrorMessage,
  getLoginNotice,
  getSafeCallbackPath,
} from "@/app/_lib/login";
import LoginOptions from "./_components/login_options";

export const metadata: Metadata = { title: "Entrar" };

interface LoginPageProps {
  searchParams: {
    callbackUrl?: string | string[];
    error?: string | string[];
    notice?: string | string[];
  };
}

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  const callbackUrl = getSafeCallbackPath(searchParams.callbackUrl, APP_ORIGIN);
  const session = await getServerSession(authOptions);
  if (session?.user) redirect(callbackUrl);

  const providers = authOptions.providers
    .filter(({ type }) => type === "oauth")
    .map(({ id, name }) => ({ id, name }));
  const canSendEmail = authOptions.providers.some(
    ({ type }) => type === "email",
  );
  const notice = getLoginNotice(searchParams.notice);

  return (
    <AuthPage
      title="Entrar no FSW Food"
      description="Faça login para finalizar pedidos, favoritar e avaliar restaurantes."
    >
      {notice && <FormAlert variant="success">{notice}</FormAlert>}
      {searchParams.error && (
        <FormAlert>{getLoginErrorMessage(searchParams.error)}</FormAlert>
      )}

      <LoginOptions
        providers={providers}
        canSendEmail={canSendEmail}
        callbackUrl={callbackUrl}
      />
    </AuthPage>
  );
};

export default LoginPage;
