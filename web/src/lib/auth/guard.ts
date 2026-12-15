// Session guard for server actions and server components (#76). Pure.

export type SessionUser = { id: string; name?: string | null; email?: string | null };
export type MaybeSession = { user?: Partial<SessionUser> | null } | null | undefined;

/** Thrown when a request that needs a signed-in user has none. */
export class UnauthenticatedError extends Error {
  constructor() {
    super("Not signed in");
    this.name = "UnauthenticatedError";
  }
}

/**
 * Returns the signed-in user, or throws `UnauthenticatedError`. Server actions
 * call this first, so an anonymous request never reaches the database.
 */
export function userFromSession(_session: MaybeSession): SessionUser {
  return { id: "" }; // RED stub
}
