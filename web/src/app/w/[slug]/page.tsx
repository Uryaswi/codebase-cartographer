import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { can } from "@/lib/auth/policy";
import { db } from "@/lib/db";
import { addMember, createProject, updateMember } from "@/server/actions/workspaces";
import { requireRoleOr404 } from "@/server/access";

export const metadata: Metadata = { title: "Workspace · Codebase Cartographer" };

export default function WorkspacePage({ params }: PageProps<"/w/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-12">
      <Suspense fallback={<p className="text-zinc-600">Loading…</p>}>
        <Workspace params={params} />
      </Suspense>
    </main>
  );
}

async function Workspace({ params }: { params: PageProps<"/w/[slug]">["params"] }) {
  const { slug } = await params;
  const { workspace, role, user } = await requireRoleOr404(slug, "view");
  const [projects, members] = await Promise.all([
    db.project.findMany({
      where: { workspaceId: workspace.id },
      include: { _count: { select: { snapshots: true } } },
      orderBy: { name: "asc" },
    }),
    db.membership.findMany({
      where: { workspaceId: workspace.id },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const isAdmin = can(role, "member:manage");
  return (
    <>
      <header className="flex flex-col gap-1">
        <Link href="/w" className="text-sm underline">
          ← All workspaces
        </Link>
        <h1 className="text-2xl font-semibold">{workspace.name}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          You are {isAdmin ? "an Admin" : "a Member"} of this workspace.
        </p>
      </header>

      <section aria-labelledby="projects" className="flex flex-col gap-3">
        <h2 id="projects" className="text-lg font-medium">
          Projects
        </h2>
        {projects.length === 0 ? (
          <p className="text-zinc-600 dark:text-zinc-400">
            No projects yet.
            {isAdmin ? " Create one, then upload a snapshot." : " Ask an Admin to add one."}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {projects.map((p) => (
              <li key={p.id} className="rounded-md border p-3">
                <Link href={`/w/${slug}/${p.slug}`} className="font-medium underline">
                  {p.name}
                </Link>{" "}
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  · {p._count.snapshots} snapshot(s)
                </span>
              </li>
            ))}
          </ul>
        )}
        {isAdmin && (
          <ActionForm action={createProject.bind(null, slug)} submitLabel="Create project">
            <label className="flex flex-col text-sm">
              Project name
              <input name="name" required maxLength={80} className="rounded-md border px-2 py-1" />
            </label>
          </ActionForm>
        )}
      </section>

      <section aria-labelledby="members" className="flex flex-col gap-3">
        <h2 id="members" className="text-lg font-medium">
          Members
        </h2>
        <ul className="flex flex-col gap-2">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
              <span className="min-w-40">
                {m.user.name ?? m.user.email ?? "Unknown"}
                {m.userId === user.id && " (you)"}
              </span>
              <span className="text-sm">{m.role === "ADMIN" ? "Admin" : "Member"}</span>
              {isAdmin && (
                <ActionForm action={updateMember.bind(null, slug, m.id)} submitLabel="Apply">
                  <label className="text-sm">
                    <span className="sr-only">New role for {m.user.name ?? m.user.email}</span>
                    <select
                      name="role"
                      defaultValue={m.role}
                      className="rounded-md border px-2 py-1"
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="MEMBER">Member</option>
                      <option value="REMOVE">Remove from workspace</option>
                    </select>
                  </label>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
        {isAdmin && (
          <ActionForm action={addMember.bind(null, slug)} submitLabel="Add member">
            <label className="flex flex-col text-sm">
              Email (they must have signed in once)
              <input name="email" type="email" required className="rounded-md border px-2 py-1" />
            </label>
            <label className="flex flex-col text-sm">
              Role
              <select name="role" defaultValue="MEMBER" className="rounded-md border px-2 py-1">
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
            </label>
          </ActionForm>
        )}
      </section>
    </>
  );
}
