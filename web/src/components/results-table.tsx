import type { CouplingResult } from "@/lib/analysis/coupling";
import type { HotspotResult } from "@/lib/analysis/hotspots";
import type { KnowledgeResult } from "@/lib/analysis/knowledge";

const cell = "border-b px-3 py-1.5 text-left";
const num = "border-b px-3 py-1.5 text-right tabular-nums";

function Empty({ what }: { what: string }) {
  return <p className="text-zinc-600 dark:text-zinc-400">No {what} at these thresholds.</p>;
}

export function HotspotsTable({ rows }: { rows: HotspotResult[] }) {
  if (rows.length === 0) return <Empty what="hotspots" />;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Hotspots: revisions × current size</caption>
      <thead>
        <tr>
          <th scope="col" className={cell}>
            Path
          </th>
          <th scope="col" className={num}>
            Revisions
          </th>
          <th scope="col" className={num}>
            Churn
          </th>
          <th scope="col" className={num}>
            Size
          </th>
          <th scope="col" className={num}>
            Score
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.path}>
            <td className={`${cell} font-mono`}>{r.path}</td>
            <td className={num}>{r.revisions}</td>
            <td className={num}>{r.churn}</td>
            <td className={num}>{r.size}</td>
            <td className={num}>{r.score}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CouplingTable({ rows }: { rows: CouplingResult[] }) {
  if (rows.length === 0) return <Empty what="coupled pairs" />;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Change coupling: files that change in the same commits</caption>
      <thead>
        <tr>
          <th scope="col" className={cell}>
            File A
          </th>
          <th scope="col" className={cell}>
            File B
          </th>
          <th scope="col" className={num}>
            Shared
          </th>
          <th scope="col" className={num}>
            Degree
          </th>
          <th scope="col" className={cell}>
            Modules
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.fileA}|${r.fileB}`}>
            <td className={`${cell} font-mono`}>{r.fileA}</td>
            <td className={`${cell} font-mono`}>{r.fileB}</td>
            <td className={num}>{r.shared}</td>
            <td className={num}>{r.degree}%</td>
            <td className={cell}>
              {r.crossModule ? (
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  ⚠ cross-module
                </span>
              ) : (
                "same module"
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function KnowledgeTable({ rows }: { rows: KnowledgeResult[] }) {
  if (rows.length === 0) return <Empty what="knowledge silos" />;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Knowledge risk: files dominated by one author</caption>
      <thead>
        <tr>
          <th scope="col" className={cell}>
            Path
          </th>
          <th scope="col" className={num}>
            Revs
          </th>
          <th scope="col" className={num}>
            Authors
          </th>
          <th scope="col" className={cell}>
            Top author
          </th>
          <th scope="col" className={num}>
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.path}>
            <td className={`${cell} font-mono`}>{r.path}</td>
            <td className={num}>{r.revs}</td>
            <td className={num}>{r.authors}</td>
            <td className={cell}>{r.topAuthor}</td>
            <td className={num}>{r.share}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
