import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import Header from "./_components/header";
import { Button } from "./_components/ui/button";

const NotFound = () => (
  <>
    <Header />
    <div className="flex flex-col items-center gap-4 px-5 py-20 text-center">
      <SearchXIcon size={56} className="text-primary" />
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <p className="text-sm text-muted-foreground">
        O endereço não existe ou o item foi removido.
      </p>
      <Button asChild>
        <Link href="/">Voltar para o início</Link>
      </Button>
    </div>
  </>
);

export default NotFound;
