// Route rules for authentication (#76). Pure: no request, cookie or env access.

/** Where a signed-in user lands when no safe callback URL is given. */
export const DEFAULT_SIGNED_IN_PATH = "/w";

/** The sign-in page. */
export const SIGN_IN_PATH = "/signin";

/** True for paths that need a session: every `/w` workspace route. */
export function isProtectedPath(pathname: string): boolean {
  const path = pathname.split("?")[0];
  return path === DEFAULT_SIGNED_IN_PATH || path.startsWith(`${DEFAULT_SIGNED_IN_PATH}/`);
}

/**
 * The callback URL to return to after sign-in. Only same-origin relative paths
 * are allowed (OWASP A01: no open redirects); anything else falls back to the
 * default signed-in path.
 */
export function safeCallbackUrl(raw: string | null | undefined): string {
  return raw && isSameOriginPath(raw) ? raw : DEFAULT_SIGNED_IN_PATH;
}

/** `/path` is same-origin; `//host` and `/\host` are treated by browsers as other hosts. */
function isSameOriginPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

/** The sign-in URL that returns the user to `pathnameAndSearch` afterwards. */
export function signInRedirectPath(pathnameAndSearch: string): string {
  return `${SIGN_IN_PATH}?callbackUrl=${encodeURIComponent(pathnameAndSearch)}`;
}
