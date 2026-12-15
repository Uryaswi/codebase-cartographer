/** Python-fnmatch-compatible glob matching for --exclude patterns. PURE. */

const cache = new Map<string, RegExp>();

/** `*` matches anything (including `/`), `?` one character, `[...]` a class. */
export function globToRegExp(pattern: string): RegExp {
  const cached = cache.get(pattern);
  if (cached) return cached;
  const regex = new RegExp(`^${joinStars(tokenize(pattern))}$`, "s");
  cache.set(pattern, regex);
  return regex;
}

const STAR = Symbol("star");
type Token = string | typeof STAR;

/** Regex fragments for each glob element; consecutive `*` collapse to one STAR. */
function tokenize(pattern: string): Token[] {
  const tokens: Token[] = [];
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    const charClass = ch === "[" ? classAt(pattern, i) : null;
    if (ch === "*") {
      if (tokens[tokens.length - 1] !== STAR) tokens.push(STAR);
    } else if (ch === "?") tokens.push(".");
    else if (charClass) {
      tokens.push(charClass.source);
      i = charClass.end;
    } else tokens.push(ch.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  }
  return tokens;
}

/**
 * Like fnmatch.translate: the fixed text between two stars is matched once, with
 * `(?=(.*?FIXED))\N` (an atomic group emulated by lookahead + backreference). This
 * stops the catastrophic backtracking that plain `.*` gives on `*a*a*a*b`.
 */
function joinStars(tokens: Token[]): string {
  let i = 0;
  let source = "";
  while (i < tokens.length && tokens[i] !== STAR) source += tokens[i++] as string;
  let group = 0;
  while (i < tokens.length) {
    i += 1; // skip the STAR
    let fixed = "";
    while (i < tokens.length && tokens[i] !== STAR) fixed += tokens[i++] as string;
    if (i === tokens.length) return `${source}.*${fixed}`;
    group += 1;
    source += `(?=(.*?${fixed}))\\${group}`;
  }
  return source;
}

/**
 * The `[...]` class starting at `start`, ported from Python's fnmatch.translate:
 * a leading `!` negates, a `]` right after `[` or `[!` is a member, `-` at either
 * end is literal, reversed ranges (`z-a`) are dropped, and an empty class never
 * matches. Unclosed → null (a literal `[`).
 */
function classAt(pattern: string, start: number): { source: string; end: number } | null {
  const first = start + 1;
  let j = first;
  if (pattern[j] === "!") j += 1;
  if (pattern[j] === "]") j += 1;
  const end = pattern.indexOf("]", j);
  if (end === -1) return null;
  const raw = pattern.slice(first, end);
  let stuff = raw.includes("-") ? rangeBody(pattern, first, end) : escapeClass(raw);
  stuff = stuff.replace(/[&~|]/g, "\\$&");
  if (stuff === "") return { source: "(?!)", end };
  if (stuff === "!") return { source: ".", end };
  if (stuff[0] === "!") stuff = `^${stuff.slice(1)}`;
  else if (stuff[0] === "^" || stuff[0] === "[") stuff = `\\${stuff}`;
  return { source: `[${stuff}]`, end };
}

/** fnmatch's range handling: split on range hyphens, drop reversed ranges, escape the rest. */
function rangeBody(pattern: string, first: number, end: number): string {
  const chunks: string[] = [];
  let i = first;
  let k = pattern[first] === "!" ? first + 2 : first + 1;
  for (;;) {
    k = pattern.indexOf("-", k);
    if (k < 0 || k >= end) break;
    chunks.push(pattern.slice(i, k));
    i = k + 1;
    k += 3;
  }
  const last = pattern.slice(i, end);
  if (last) chunks.push(last);
  else chunks[chunks.length - 1] += "-";
  for (let n = chunks.length - 1; n > 0; n -= 1) {
    const prev = chunks[n - 1];
    if (prev[prev.length - 1] > chunks[n][0]) {
      chunks[n - 1] = prev.slice(0, -1) + chunks[n].slice(1);
      chunks.splice(n, 1);
    }
  }
  return chunks.map((c) => escapeClass(c).replace(/-/g, "\\-")).join("-");
}

/** Escape what is special inside a JS character class (backslash and `]`). */
function escapeClass(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/]/g, "\\]");
}

export function isExcluded(path: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => globToRegExp(pattern).test(path));
}

/** Code-point order, like Python's str comparison. */
export function byPath(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
