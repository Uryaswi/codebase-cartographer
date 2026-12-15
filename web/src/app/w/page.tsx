import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { UnauthenticatedError } from "@/lib/auth/guard";
import { DEFAULT_SIGNED_IN_PATH, signInRedirectPath } from "@/lib/auth/routes";
import { requireUser } from "@/lib/auth/session";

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
  return (
    <div className="flex flex-col gap-4">
      <p>
        Signed in as <strong>{user.name ?? user.email ?? "GitHub user"}</strong>.
      </p>
      <p className="text-zinc-600 dark:text-zinc-400">No workspaces yet.</p>
      <form action={signOutAction}>
        <button type="submit" className="rounded-md border px-3 py-1.5 text-sm">
          Sign out
        </button>
      </form>
    </div>
  );
}
