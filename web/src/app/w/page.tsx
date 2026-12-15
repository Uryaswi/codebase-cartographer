import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { UnauthenticatedError } from "@/lib/auth/guard";
import { DEFAULT_SIGNED_IN_PATH, signInRedirectPath } from "@/lib/auth/routes";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { createWorkspace } from "@/server/actions/workspaces";

import { signOutAction } from "./actions";

export const metadata: Metadata = { title: "Workspaces · Codebase Cartographer" };

export default function WorkspacesPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">Your workspaces</h1>
      <Suspense fallback={<p className="text-zinc-600">Loading…</p>}>
        <SignedInPanel />
      </Suspense>
    </main>
  );
}

async function SignedInPanel() {
  const user = await requireUser().catch((error: unknown) => {
    // The proxy already redirects; this guards against a session that expired since.
    if (error instanceof UnauthenticatedError) redirect(signInRedirectPath(DEFAULT_SIGNED_IN_PATH));
    throw error;
  });
  const memberships = await db.membership.findMany({
    where: { userId: user.id },
    include: { workspace: { include: { _count: { select: { projects: true } } } } },
    orderBy: { createdAt: "asc" },
  });
  return (
    <div className="flex flex-col gap-6">
      <p>
        Signed in as <strong>{user.name ?? user.email ?? "GitHub user"}</strong>.
      </p>
      {memberships.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">No workspaces yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {memberships.map(({ workspace, role }) => (
            <li key={workspace.id} className="rounded-md border p-3">
              <Link href={`/w/${workspace.slug}`} className="font-medium underline">
                {workspace.name}
              </Link>{" "}
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                · {role === "ADMIN" ? "Admin" : "Member"} · {workspace._count.projects} project(s)
              </span>
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="new-workspace" className="flex flex-col gap-2">
        <h2 id="new-workspace" className="font-medium">
          Create a workspace
        </h2>
        <ActionForm action={createWorkspace} submitLabel="Create workspace">
          <label className="flex flex-col text-sm">
            Name
            <input name="name" required maxLength={80} className="rounded-md border px-2 py-1" />
          </label>
        </ActionForm>
      </section>
      <form action={signOutAction}>
        <button type="submit" className="rounded-md border px-3 py-1.5 text-sm">
          Sign out
        </button>
      </form>
    </div>
  );
}
