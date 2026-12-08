import { Metadata } from "next";
import Header from "@/app/_components/header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/_components/ui/card";
import { requireSession } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import ChangePasswordForm from "./_components/change_password_form";
import TwoFactorForm from "./_components/two_factor_form";

export const metadata: Metadata = {
  title: "Minha conta",
  robots: { index: false },
};

const PROVIDER_NAMES: Record<string, string> = {
  google: "Google",
  github: "GitHub",
};

/** The signed-in user's sign-in methods: password and the e-mailed code for password sign-ins. */
const AccountPage = async () => {
  const session = await requireSession("/account");
  const user = await db.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      passwordHash: true,
      twoFactorEnabled: true,
      accounts: { select: { provider: true } },
    },
  });
  const hasPassword = user.passwordHash !== null;
  const signInMethods = [
    ...user.accounts.map(
      ({ provider }) => PROVIDER_NAMES[provider] ?? provider,
    ),
    "link por e-mail",
    ...(hasPassword ? ["senha"] : []),
  ];

  return (
    <>
      <Header />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-6">
        <div>
          <h1 className="text-2xl font-bold">Minha conta</h1>
          <p className="text-sm text-muted-foreground">
            {user.name && `${user.name} · `}
            {user.email}
          </p>
          <p className="text-sm text-muted-foreground">
            Formas de entrar: {signInMethods.join(", ")}.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {hasPassword ? "Alterar senha" : "Criar senha"}
            </CardTitle>
            <CardDescription>
              {hasPassword
                ? "Depois da troca você sai da conta em todos os aparelhos e entra de novo com a nova senha."
                : "Com uma senha você também pode entrar com e-mail e senha. Depois de criar, você entra de novo."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm hasPassword={hasPassword} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Verificação em duas etapas
            </CardTitle>
            <CardDescription>
              Ao entrar com senha, pedimos também um código de 6 dígitos enviado
              para o seu e-mail. O Google, o GitHub e o link por e-mail não
              pedem o código.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasPassword ? (
              <TwoFactorForm isEnabled={user.twoFactorEnabled} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Crie uma senha para poder ligar a verificação em duas etapas.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default AccountPage;
