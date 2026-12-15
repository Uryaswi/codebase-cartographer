import "server-only";

import { notFound, redirect } from "next/navigation";

import { UnauthenticatedError } from "@/lib/auth/guard";
import { signInRedirectPath } from "@/lib/auth/routes";

import { type Action, authorize, NotFoundError, type Role } from "@/lib/auth/policy";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export type Access = {
  user: { id: string; name?: string | null; email?: string | null };
  workspace: { id: string; name: string; slug: string };
  role: Role;
};

/**
 * W5 AC4: the signed-in user's role in a workspace, checked against `action`
 * BEFORE any read or write. Non-members get NotFoundError (404, AC2); members
 * without permission get ForbiddenError.
 */
export async function requireRole(workspaceSlug: string, action: Action): Promise<Access> {
  const user = await requireUser();
  const membership = await db.membership.findFirst({
    where: { userId: user.id, workspace: { slug: workspaceSlug } },
    include: { workspace: { select: { id: true, name: true, slug: true } } },
  });
  authorize(membership?.role ?? null, action);
  return { user, workspace: membership!.workspace, role: membership!.role };
}

/** For pages: like requireRole, but a non-member sees the 404 page. */
export async function requireRoleOr404(workspaceSlug: string, action: Action): Promise<Access> {
  // Session expired since the proxy check: back to sign-in rather than the error page.
  try {
    return await requireRole(workspaceSlug, action);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    if (error instanceof UnauthenticatedError) redirect(signInRedirectPath(`/w/${workspaceSlug}`));
    throw error;
  }
}
