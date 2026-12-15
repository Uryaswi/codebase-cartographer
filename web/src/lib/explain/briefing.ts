/** W8: what the explain-risks agent is asked to investigate. PURE. */
import { analyzeCoupling } from "../analysis/coupling";
import { byPath } from "../analysis/globs";
import { rankHotspots } from "../analysis/hotspots";
import { analyzeKnowledge } from "../analysis/knowledge";
import type { Commit } from "../analysis/types";

export type Briefing = { prompt: string; files: string[] };

export function buildBriefing(
  commits: Commit[],
  sizes: Record<string, number>,
  options: { top?: number; exclude?: readonly string[] } = {},
): Briefing {
  const top = options.top ?? 5;
  const exclude = options.exclude ?? [];
  const hotspots = rankHotspots(commits, sizes, { top, exclude });
  const coupling = analyzeCoupling(commits, { exclude })
    .filter((r) => r.crossModule)
    .slice(0, top);
  const silos = analyzeKnowledge(commits, { exclude }).slice(0, top);
  const sections = [
    section(
      "Hotspots",
      hotspots.map((h) => `${h.path} (revisions ${h.revisions}, size ${h.size}, score ${h.score})`),
    ),
    section(
      "Cross-module coupling",
      coupling.map(
        (c) => `${c.fileA} <-> ${c.fileB} (shared ${c.shared}, degree ${c.degree}%, cross-module)`,
      ),
    ),
    section(
      "Knowledge silos",
      silos.map((k) => `${k.path} (${k.revs} revisions, ${k.share}% by ${k.topAuthor})`),
    ),
  ];
  const files = new Set([
    ...hotspots.map((h) => h.path),
    ...coupling.flatMap((c) => [c.fileA, c.fileB]),
    ...silos.map((k) => k.path),
  ]);
  return { prompt: [INTRO, ...sections, TASK].join("\n\n"), files: [...files].sort(byPath) };
}

function section(title: string, lines: string[]): string {
  if (lines.length === 0) return `${title}: none found.`;
  return `${title}:\n${lines.map((l) => `- ${l}`).join("\n")}`;
}

const INTRO =
  "Codebase Cartographer mined this repository's git history and found the risks below. " +
  "Numbers come from the PRD formulas: hotspot score = revisions x current lines; " +
  "coupling degree = 200 x shared commits / (revs A + revs B); share = top author's commits / revisions.";

const TASK = [
  "Open the files with Read, Grep and Glob (read-only) and explain each risk to a developer new to this codebase.",
  "Write a Markdown report with one section per finding:",
  "- what the file or pair does (from the code, in one or two sentences),",
  "- why the history makes it risky, citing the numbers above,",
  "- one concrete action (a refactor, a test to add, or who to pair with).",
  "Keep it under 600 words. If a file no longer exists, say so and skip it.",
].join("\n");
