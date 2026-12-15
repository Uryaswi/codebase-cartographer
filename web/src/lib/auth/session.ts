import "server-only";

import { auth } from "@/auth";
import { type SessionUser, userFromSession } from "@/lib/auth/guard";

/**
 * The signed-in user, or `UnauthenticatedError`. Call it first in every server
 * action and data loader, before any database access.
 */
export async function requireUser(): Promise<SessionUser> {
  return userFromSession(await auth());
}
