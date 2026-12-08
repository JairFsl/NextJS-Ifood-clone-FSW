import { PrismaAdapter } from "@auth/prisma-adapter";
import { AuthOptions, getServerSession, Session } from "next-auth";
import { Adapter } from "next-auth/adapters";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import type { Provider } from "next-auth/providers/index";
import { redirect } from "next/navigation";
import { appMailer } from "./account_emails";
import { canSendSignInLink } from "./auth_tokens";
import { createEmailProvider } from "./email_sign_in";
import { authorizeWithPassword } from "./password_sign_in";
import { db } from "./prisma";

const { GITHUB_ID, GITHUB_SECRET } = process.env;

/** The app's own origin, the only one sign-in callbacks may send people to. */
export const APP_ORIGIN = new URL(
  process.env.NEXTAUTH_URL ?? "http://localhost:3000",
).origin;
const emailProvider = createEmailProvider(
  appMailer,
  process.env.EMAIL_FROM,
  canSendSignInLink,
);

/** Google and password are always on; GitHub and the e-mail link join only when they are configured. */
const providers: Provider[] = [
  CredentialsProvider({
    id: "credentials",
    name: "E-mail e senha",
    credentials: {
      email: { type: "email" },
      password: { type: "password" },
      code: { type: "text" },
    },
    authorize: authorizeWithPassword,
  }),
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
  }),
  ...(GITHUB_ID && GITHUB_SECRET
    ? [GitHubProvider({ clientId: GITHUB_ID, clientSecret: GITHUB_SECRET })]
    : []),
  ...(emailProvider ? [emailProvider] : []),
];

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(db) as Adapter,
  providers,
  pages: {
    signIn: "/login",
    verifyRequest: "/login/check-email",
    error: "/login/error",
  },
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token }) {
      const user = token.sub
        ? await db.user.findUnique({
            where: { id: token.sub },
            select: {
              name: true,
              email: true,
              image: true,
              role: true,
              passwordChangedAt: true,
            },
          })
        : null;
      if (!user || isIssuedBefore(token.iat, user.passwordChangedAt)) {
        throw new Error("Session revoked");
      }

      return {
        ...token,
        name: user.name,
        email: user.email,
        picture: user.image,
        role: user.role,
      };
    },
    async session({ session, token }) {
      session.user = {
        id: token.sub!,
        name: token.name,
        email: token.email,
        image: token.picture,
        role: token.role!,
      };
      return session;
    },
  },
};

/** A session issued before the last password change no longer counts (same-second tokens still do). */
const isIssuedBefore = (issuedAt: unknown, changedAt: Date | null) =>
  typeof issuedAt === "number" &&
  changedAt !== null &&
  issuedAt < Math.floor(changedAt.getTime() / 1000);

/** The role comes from the database on every request (jwt callback), so revoking it takes effect immediately. */
export const isAdmin = (session: Session | null) =>
  session?.user.role === "ADMIN";

/**
 * The signed-in session, or a redirect to the login page that comes back to `callbackPath`.
 * The middleware already sends visitors away; this also covers sessions ended after a password change.
 */
export async function requireSession(callbackPath: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect(`/login?${new URLSearchParams({ callbackUrl: callbackPath })}`);
  }
  return session;
}
