import { PrismaAdapter } from "@auth/prisma-adapter";
import { AuthOptions, Session } from "next-auth";
import { Adapter } from "next-auth/adapters";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import type { Provider } from "next-auth/providers/index";
import { createEmailProvider } from "./email_sign_in";
import { createMailer } from "./mailer";
import { db } from "./prisma";

const { GITHUB_ID, GITHUB_SECRET } = process.env;
const emailProvider = createEmailProvider(createMailer());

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
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token }) {
      const user = token.sub
        ? await db.user.findUnique({
            where: { id: token.sub },
            select: { name: true, email: true, image: true, role: true },
          })
        : null;
      if (!user) throw new Error("Session revoked");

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

/** The role comes from the database on every request (jwt callback), so revoking it takes effect immediately. */
export const isAdmin = (session: Session | null) =>
  session?.user.role === "ADMIN";
