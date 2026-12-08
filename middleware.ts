import { withAuth } from "next-auth/middleware";

/** Pages that need a signed-in user: visitors go to the login page, which brings them back afterwards. */
export default withAuth({ pages: { signIn: "/login" } });

/**
 * Next reads this config at build time, so it must stay a literal. Server Actions (next-action header)
 * are left out: they check the session themselves and answer with an error code, not a redirect.
 */
export const config = {
  matcher: [
    {
      source: "/orders",
      missing: [{ type: "header", key: "next-action" }],
    },
    {
      source: "/favoriteRestaurants",
      missing: [{ type: "header", key: "next-action" }],
    },
    {
      source: "/account",
      missing: [{ type: "header", key: "next-action" }],
    },
    {
      source: "/admin/:path*",
      missing: [{ type: "header", key: "next-action" }],
    },
  ],
};
