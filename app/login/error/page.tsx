import { Metadata } from "next";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import Header from "@/app/_components/header";
import { Button } from "@/app/_components/ui/button";
import { getLoginErrorMessage } from "@/app/_lib/login";

export const metadata: Metadata = {
  title: "Erro ao entrar",
  robots: { index: false },
};

interface LoginErrorPageProps {
  searchParams: { error?: string | string[] };
}

const LoginErrorPage = ({ searchParams }: LoginErrorPageProps) => (
  <>
    <Header />
    <div
      role="alert"
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-5 py-16 text-center"
    >
      <TriangleAlertIcon size={56} className="text-primary" />
      <h1 className="text-2xl font-bold">Não foi possível entrar</h1>
      <p className="text-sm text-muted-foreground">
        {getLoginErrorMessage(searchParams.error)}
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/login">Voltar para o login</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Ir para o início</Link>
        </Button>
      </div>
    </div>
  </>
);

export default LoginErrorPage;
