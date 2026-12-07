import { PrismaAdapter } from "@auth/prisma-adapter";
import { AuthOptions, Session } from "next-auth";
import { Adapter } from "next-auth/adapters";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import type { Provider } from "next-auth/providers/index";
import { db } from "./prisma";

const { GITHUB_ID, GITHUB_SECRET } = process.env;

/** Google is required; GitHub joins only when its credentials are set. */
const providers: Provider[] = [
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
  }),
  ...(GITHUB_ID && GITHUB_SECRET
    ? [GitHubProvider({ clientId: GITHUB_ID, clientSecret: GITHUB_SECRET })]
    : []),
];

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(db) as Adapter,
  providers,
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
