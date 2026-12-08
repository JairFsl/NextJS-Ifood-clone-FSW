import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Header from "@/app/_components/header";
import { authOptions } from "@/app/_lib/auth";
import { getLoginErrorMessage, getSafeCallbackPath } from "@/app/_lib/login";
import LoginOptions from "./_components/login_options";

export const metadata: Metadata = { title: "Entrar" };

const APP_ORIGIN = new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3000")
  .origin;

interface LoginPageProps {
  searchParams: { callbackUrl?: string | string[]; error?: string | string[] };
}

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  const callbackUrl = getSafeCallbackPath(searchParams.callbackUrl, APP_ORIGIN);
  const session = await getServerSession(authOptions);
  if (session?.user) redirect(callbackUrl);

  const providers = authOptions.providers
    .filter(({ type }) => type === "oauth")
    .map(({ id, name }) => ({ id, name }));
  const hasEmail = authOptions.providers.some(({ type }) => type === "email");

  return (
    <>
      <Header />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-10">
        <div>
          <h1 className="text-2xl font-bold">Entrar no FSW Food</h1>
          <p className="text-sm text-muted-foreground">
            Faça login para finalizar pedidos, favoritar e avaliar restaurantes.
          </p>
        </div>

        {searchParams.error && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            {getLoginErrorMessage(searchParams.error)}
          </p>
        )}

        <LoginOptions
          providers={providers}
          hasEmail={hasEmail}
          callbackUrl={callbackUrl}
        />
      </div>
    </>
  );
};

export default LoginPage;
