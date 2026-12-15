import Link from "next/link";

const ANALYSES = [
  {
    title: "Hotspots",
    body: "Files ranked by revisions × current size: large files that keep changing.",
  },
  {
    title: "Change coupling",
    body: "Files that change in the same commits, with pairs across top-level modules flagged.",
  },
  {
    title: "Knowledge risk",
    body: "Files that one author dominates, so a single departure leaves nobody who knows them.",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-20">
      <header className="flex flex-col gap-4">
        <nav className="flex justify-end">
          <Link
            href="/signin"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-700"
          >
            Sign in
          </Link>
        </nav>
        <h1 className="text-4xl font-semibold tracking-tight">Codebase Cartographer</h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Find the risky parts of a codebase from its git history, then share the findings with your
          team.
        </p>
      </header>

      <section aria-labelledby="analyses-heading" className="flex flex-col gap-4">
        <h2 id="analyses-heading" className="text-xl font-semibold">
          What it finds
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {ANALYSES.map((analysis) => (
            <li
              key={analysis.title}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <h3 className="font-medium">{analysis.title}</h3>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{analysis.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-heading" className="flex flex-col gap-3">
        <h2 id="start-heading" className="text-xl font-semibold">
          Get started
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Export a snapshot from any local repository, then upload it to a project.
        </p>
        <pre className="overflow-x-auto rounded-lg bg-zinc-100 p-4 font-mono text-sm dark:bg-zinc-900">
          <code>carto export --repo path/to/repo &gt; snapshot.json</code>
        </pre>
      </section>
    </main>
  );
}
