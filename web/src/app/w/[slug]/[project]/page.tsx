import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ActionForm } from "@/components/action-form";
import { CouplingTable, HotspotsTable, KnowledgeTable } from "@/components/results-table";
import { analyzeCoupling } from "@/lib/analysis/coupling";
import { rankHotspots } from "@/lib/analysis/hotspots";
import { analyzeKnowledge } from "@/lib/analysis/knowledge";
import type { Commit } from "@/lib/analysis/types";
import { can } from "@/lib/auth/policy";
import { type DashboardParams, parseDashboardParams, type Tab } from "@/lib/dashboard/params";
import { db } from "@/lib/db";
import { uploadSnapshot } from "@/server/actions/snapshots";
import { requireRoleOr404 } from "@/server/access";

export const metadata: Metadata = { title: "Project · Codebase Cartographer" };

type Props = PageProps<"/w/[slug]/[project]">;

export default function ProjectPage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-12">
      <Suspense fallback={<p className="text-zinc-600">Loading…</p>}>
        <Project params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Project({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { slug, project: projectSlug } = await params;
  const { workspace, role } = await requireRoleOr404(slug, "view");
  const project = await db.project.findUnique({
    where: { workspaceId_slug: { workspaceId: workspace.id, slug: projectSlug } },
  });
  if (!project) notFound();
  const snapshot = await db.snapshot.findFirst({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
  });
  const options = parseDashboardParams(await searchParams);
  const canUpload = can(role, "snapshot:upload");
  return (
    <>
      <header className="flex flex-col gap-1">
        <Link href={`/w/${slug}`} className="text-sm underline">
          ← {workspace.name}
        </Link>
        <h1 className="text-2xl font-semibold">{project.name}</h1>
        {snapshot && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Latest snapshot: {snapshot.commitCount} commits, generated{" "}
            {snapshot.generatedAt.toISOString().slice(0, 10)}.
          </p>
        )}
      </header>
      {canUpload && (
        <section aria-labelledby="upload" className="flex flex-col gap-2">
          <h2 id="upload" className="text-lg font-medium">
            Upload a snapshot
          </h2>
          <ActionForm action={uploadSnapshot.bind(null, slug, projectSlug)} submitLabel="Upload">
            <label className="flex flex-col text-sm">
              snapshot.json (from <code>carto export</code>, max 5 MB)
              <input name="file" type="file" accept="application/json,.json" required />
            </label>
          </ActionForm>
        </section>
      )}
      {snapshot ? (
        <Analysis
          base={`/w/${slug}/${projectSlug}`}
          commits={snapshot.commits as Commit[]}
          sizes={snapshot.sizes as Record<string, number>}
          options={options}
        />
      ) : (
        <EmptyState canUpload={canUpload} />
      )}
    </>
  );
}

function EmptyState({ canUpload }: { canUpload: boolean }) {
  return (
    <section className="flex flex-col gap-2 rounded-md border p-4">
      <h2 className="font-medium">No snapshot yet</h2>
      <p className="text-sm">Export one from any local git repository:</p>
      <pre className="overflow-x-auto rounded bg-zinc-100 p-3 text-sm dark:bg-zinc-900">
        <code>carto export --repo path/to/repo --anonymize &gt; snapshot.json</code>
      </pre>
      <p className="text-sm">
        {canUpload ? "Then upload it above." : "Then ask a workspace Admin to upload it."}
      </p>
    </section>
  );
}

const TABS: { id: Tab; label: string }[] = [
  { id: "hotspots", label: "Hotspots" },
  { id: "coupling", label: "Change coupling" },
  { id: "knowledge", label: "Knowledge risk" },
];

function Analysis(props: {
  base: string;
  commits: Commit[];
  sizes: Record<string, number>;
  options: DashboardParams;
}) {
  const { base, commits, sizes, options: o } = props;
  return (
    <section aria-labelledby="analysis" className="flex flex-col gap-4">
      <h2 id="analysis" className="sr-only">
        Analysis
      </h2>
      <nav aria-label="Analyses" className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`${base}?tab=${t.id}`}
            aria-current={o.tab === t.id ? "page" : undefined}
            className={`rounded-md border px-3 py-1.5 text-sm ${o.tab === t.id ? "font-semibold underline" : ""}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <Thresholds options={o} />
      {o.tab === "hotspots" && (
        <HotspotsTable rows={rankHotspots(commits, sizes, { top: o.top, exclude: o.exclude })} />
      )}
      {o.tab === "coupling" && (
        <CouplingTable
          rows={analyzeCoupling(commits, {
            minShared: o.minShared,
            minDegree: o.minDegree,
            maxChangesetSize: o.maxChangeset,
            exclude: o.exclude,
          }).slice(0, o.top)}
        />
      )}
      {o.tab === "knowledge" && (
        <KnowledgeTable
          rows={analyzeKnowledge(commits, {
            minRevs: o.minRevs,
            minShare: o.minShare,
            exclude: o.exclude,
          }).slice(0, o.top)}
        />
      )}
    </section>
  );
}

/** W9 #68: a GET form, so thresholds live in the URL and need no re-upload. */
function Thresholds({ options: o }: { options: DashboardParams }) {
  const field = (name: keyof DashboardParams, label: string, value: number, max: number) => (
    <label className="flex flex-col text-xs">
      {label}
      <input
        name={name}
        type="number"
        min={0}
        max={max}
        defaultValue={value}
        className="w-24 rounded-md border px-2 py-1 text-sm"
      />
    </label>
  );
  return (
    <form method="get" className="flex flex-wrap items-end gap-3 rounded-md border p-3">
      <input type="hidden" name="tab" value={o.tab} />
      {field("top", "Top N", o.top, 500)}
      {o.tab === "coupling" && field("minShared", "Min shared", o.minShared, 500)}
      {o.tab === "coupling" && field("minDegree", "Min degree %", o.minDegree, 100)}
      {o.tab === "coupling" && field("maxChangeset", "Max changeset", o.maxChangeset, 500)}
      {o.tab === "knowledge" && field("minRevs", "Min revs", o.minRevs, 500)}
      {o.tab === "knowledge" && field("minShare", "Min share %", o.minShare, 100)}
      <label className="flex flex-col text-xs">
        Exclude globs (comma-separated)
        <input
          name="exclude"
          defaultValue={o.exclude.join(", ")}
          placeholder="*.lock, docs/*"
          className="w-56 rounded-md border px-2 py-1 text-sm"
        />
      </label>
      <button type="submit" className="rounded-md border px-3 py-1.5 text-sm font-medium">
        Apply
      </button>
    </form>
  );
}
