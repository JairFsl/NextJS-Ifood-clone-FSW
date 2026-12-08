import { PrismaAdapter } from "@auth/prisma-adapter";
import { AuthOptions, Session } from "next-auth";
import { Adapter } from "next-auth/adapters";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import type { Provider } from "next-auth/providers/index";
import { createEmailProvider } from "./email_sign_in";
import { db } from "./prisma";

const { GITHUB_ID, GITHUB_SECRET } = process.env;
const emailProvider = createEmailProvider();

/** Google is required; GitHub and the e-mail link join only when they are configured. */
const providers: Provider[] = [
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
  callbacks: {
    async session({ session, user }) {
      session.user = { ...session.user, id: user.id, role: user.role };
      return session;
    },
  },
};

/** The role comes from the database on every request, so revoking it takes effect immediately. */
export const isAdmin = (session: Session | null) =>
  session?.user.role === "ADMIN";
