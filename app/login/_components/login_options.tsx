"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2Icon, MailIcon } from "lucide-react";
import { signIn } from "next-auth/react";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import {
  getLoginErrorMessage,
  LOGIN_EMAIL_STORAGE_KEY,
} from "@/app/_lib/login";

interface LoginOptionsProps {
  providers: { id: string; name: string }[];
  hasEmail: boolean;
  callbackUrl: string;
}

/** One button per OAuth provider, plus the form that e-mails a sign-in link. */
const LoginOptions = ({
  providers,
  hasEmail,
  callbackUrl,
}: LoginOptionsProps) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSending(true);
    setErrorMessage(null);

    const result = await signIn("email", {
      email: email.trim(),
      callbackUrl,
      redirect: false,
    });

    if (result?.ok && !result.error) {
      sessionStorage.setItem(LOGIN_EMAIL_STORAGE_KEY, email.trim());
      router.push("/login/check-email");
      return;
    }

    setErrorMessage(getLoginErrorMessage(result?.error ?? "EmailSignin"));
    setIsSending(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {providers.map(({ id, name }) => (
        <Button
          key={id}
          variant="outline"
          className="h-11 w-full font-semibold"
          onClick={() => signIn(id, { callbackUrl })}
        >
          Entrar com {name}
        </Button>
      ))}

      {hasEmail && (
        <>
          {providers.length > 0 && (
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border"></span>
              ou receba um link no e-mail
              <span className="h-px flex-1 bg-border"></span>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
            <label htmlFor="login-email" className="text-sm font-medium">
              E-mail
            </label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {errorMessage && (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage}
              </p>
            )}
            <Button type="submit" className="h-11 w-full" disabled={isSending}>
              {isSending ? (
                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <MailIcon className="mr-2 h-4 w-4" />
              )}
              Receber link de acesso
            </Button>
          </form>
        </>
      )}
    </div>
  );
};

export default LoginOptions;
