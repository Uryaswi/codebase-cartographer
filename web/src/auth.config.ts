import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

import { SIGN_IN_PATH } from "@/lib/auth/routes";

/**
 * Auth.js settings shared by the full server config (`src/auth.ts`) and the
 * proxy. No database adapter here, so the proxy never loads Prisma.
 * Reads AUTH_SECRET, AUTH_GITHUB_ID and AUTH_GITHUB_SECRET from the environment.
 */
export const authConfig = {
  providers: [GitHub],
  pages: { signIn: SIGN_IN_PATH },
  // JWT sessions: the proxy checks sign-in without a database round trip.
  session: { strategy: "jwt" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
