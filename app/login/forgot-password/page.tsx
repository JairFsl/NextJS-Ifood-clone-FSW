import { Metadata } from "next";
import AuthPage from "@/app/_components/auth_page";
import FormAlert from "@/app/_components/form_alert";
import { appMailer } from "@/app/_lib/account_emails";
import ForgotPasswordForm from "./_components/forgot_password_form";

export const metadata: Metadata = { title: "Esqueci minha senha" };

const ForgotPasswordPage = () => (
  <AuthPage
    title="Esqueci minha senha"
    description="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha. Também serve para criar uma senha numa conta que só entra com o Google ou com link."
  >
    {appMailer ? (
      <ForgotPasswordForm />
    ) : (
      <FormAlert>
        A troca de senha por e-mail está indisponível no momento.
      </FormAlert>
    )}
  </AuthPage>
);

export default ForgotPasswordPage;
