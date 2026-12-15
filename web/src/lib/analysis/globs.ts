/** Python-fnmatch-compatible glob matching for --exclude patterns. PURE. */

const cache = new Map<string, RegExp>();

/** `*` matches anything (including `/`), `?` one character, `[...]` a class. */
export function globToRegExp(pattern: string): RegExp {
  const cached = cache.get(pattern);
  if (cached) return cached;
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    const charClass = ch === "[" ? classAt(pattern, i) : null;
    if (ch === "*") source += ".*";
    else if (ch === "?") source += ".";
    else if (charClass) {
      source += charClass.source;
      i = charClass.end;
    } else source += ch.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  }
  const regex = new RegExp(`^${source}$`, "s");
  cache.set(pattern, regex);
  return regex;
}

/**
 * The `[...]` class starting at `start`, like fnmatch.translate: a leading `!`
 * negates, a `]` right after `[` or `[!` is a member. Unclosed → null (literal `[`).
 */
function classAt(pattern: string, start: number): { source: string; end: number } | null {
  let j = start + 1;
  if (pattern[j] === "!") j += 1;
  if (pattern[j] === "]") j += 1;
  const end = pattern.indexOf("]", j);
  if (end === -1) return null;
  let body = pattern.slice(start + 1, end).replace(/\\/g, "\\\\");
  const negate = body.startsWith("!");
  if (negate) body = body.slice(1);
  body = body.replace(/^\]/, "\\]").replace(/^\^/, "\\^");
  return { source: `[${negate ? "^" : ""}${body}]`, end };
}

export function isExcluded(path: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => globToRegExp(pattern).test(path));
}

/** Code-point order, like Python's str comparison. */
export function byPath(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
