// Route rules for authentication (#76). Pure: no request, cookie or env access.

/** Where a signed-in user lands when no safe callback URL is given. */
export const DEFAULT_SIGNED_IN_PATH = "/w";

/** The sign-in page. */
export const SIGN_IN_PATH = "/signin";

/** True for paths that need a session: every `/w` workspace route. */
export function isProtectedPath(_pathname: string): boolean {
  return false; // RED stub
}

/**
 * The callback URL to return to after sign-in. Only same-origin relative paths
 * are allowed (OWASP A01: no open redirects); anything else falls back to the
 * default signed-in path.
 */
export function safeCallbackUrl(_raw: string | null | undefined): string {
  return ""; // RED stub
}

/** The sign-in URL that returns the user to `pathnameAndSearch` afterwards. */
export function signInRedirectPath(_pathnameAndSearch: string): string {
  return ""; // RED stub
}
