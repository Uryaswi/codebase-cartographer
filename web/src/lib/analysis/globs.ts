/** Python-fnmatch-compatible glob matching for --exclude patterns. PURE. */

const cache = new Map<string, RegExp>();

/** `*` matches anything (including `/`), `?` one character, `[...]` a class. */
export function globToRegExp(pattern: string): RegExp {
  const cached = cache.get(pattern);
  if (cached) return cached;
  let source = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "*") source += ".*";
    else if (ch === "?") source += ".";
    else if (ch === "[" && pattern.indexOf("]", i + 2) !== -1) {
      const end = pattern.indexOf("]", i + 2);
      const body = pattern
        .slice(i + 1, end)
        .replace(/^!/, "^")
        .replace(/\\/g, "\\\\");
      source += `[${body}]`;
      i = end;
    } else source += ch.replace(/[.+^${}()|\\/]/g, "\\$&");
  }
  const regex = new RegExp(`^${source}$`, "s");
  cache.set(pattern, regex);
  return regex;
}

export function isExcluded(path: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => globToRegExp(pattern).test(path));
}

/** Code-point order, like Python's str comparison. */
export function byPath(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
