import { encode } from "next-auth/jwt";

const THIRTY_DAYS_S = 30 * 24 * 60 * 60;

/** A session cookie for `user`, signed like NextAuth does after a login. */
export async function createSessionCookie(user: {
  id: string;
  name?: string | null;
  email?: string | null;
}) {
  return {
    name: "next-auth.session-token",
    value: await encode({
      token: { sub: user.id, name: user.name, email: user.email },
      secret: process.env.NEXTAUTH_SECRET!,
      maxAge: THIRTY_DAYS_S,
    }),
    domain: "localhost",
    path: "/",
    expires: -1,
    httpOnly: true,
    secure: false,
    sameSite: "Lax" as const,
  };
}
