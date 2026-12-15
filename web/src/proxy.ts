import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "@/auth.config";
import { isProtectedPath, signInRedirectPath } from "@/lib/auth/routes";

const { auth } = NextAuth(authConfig);

// Anonymous requests to workspace routes go to /signin, keeping the deep link.
export default auth((request) => {
  const { pathname, search } = request.nextUrl;
  if (isProtectedPath(pathname) && !request.auth) {
    return NextResponse.redirect(new URL(signInRedirectPath(pathname + search), request.nextUrl));
  }
});

export const config = { matcher: ["/w", "/w/:path*"] };
