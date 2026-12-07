"use client";

import Image from "next/image";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "./_components/ui/button";

interface ErrorPageProps {
  reset: () => void;
}

/** Shown when a page fails to render; the header is left out because it loads data on the server. */
const ErrorPage = ({ reset }: ErrorPageProps) => (
  <>
    <div className="px-5 pt-6">
      <Link href="/">
        <Image src="/logo.png" alt="FSW IFood" height={30} width={140} />
      </Link>
    </div>
    <div
      role="alert"
      className="flex flex-col items-center gap-4 px-5 py-20 text-center"
    >
      <TriangleAlertIcon size={56} className="text-primary" />
      <h1 className="text-xl font-bold">Algo deu errado</h1>
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar esta página. Tente novamente em instantes.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>Tentar novamente</Button>
        <Button variant="outline" asChild>
          <Link href="/">Voltar para o início</Link>
        </Button>
      </div>
    </div>
  </>
);

export default ErrorPage;
