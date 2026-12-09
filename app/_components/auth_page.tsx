import Header from "@/app/_components/header";

interface AuthPageProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

/** Narrow page layout of the login and account screens. */
const AuthPage = ({ title, description, children }: AuthPageProps) => (
  <>
    <Header />
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-10">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  </>
);

export default AuthPage;
