import { withAuth } from "next-auth/middleware";

export default withAuth({ pages: { signIn: "/login" } });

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
