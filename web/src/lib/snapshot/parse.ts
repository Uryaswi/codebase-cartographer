/**
 * Parse and validate an uploaded `carto-export/1` document (W1). PURE: text in,
 * result out. No DB, no fetch, no clock.
 */

export type FileChange = { path: string; added: number; deleted: number };
export type Commit = { hash: string; date: string; author: string; changes: FileChange[] };
export type Snapshot = { generatedAt: string; commits: Commit[]; sizes: Record<string, number> };
export type FieldError = { field: string; message: string };
export type ParseResult = { ok: true; snapshot: Snapshot } | { ok: false; errors: FieldError[] };

export const SCHEMA = "carto-export/1";
export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_COMMITS = 50_000;
export const MAX_PATH_LENGTH = 1024;

type Json = Record<string, unknown>;

export function parseSnapshot(text: string): ParseResult {
  if (byteLength(text) > MAX_BYTES) return fail("document", "Document is larger than 5 MB.");
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return fail("document", "Not valid JSON.");
  }
  if (!isObject(doc)) return fail("document", "Expected a JSON object.");
  const errors: FieldError[] = [];
  if (doc.schema !== SCHEMA) errors.push({ field: "schema", message: `Expected "${SCHEMA}".` });
  if (!isIsoDate(doc.generated_at)) errors.push(dateError("generated_at"));
  if (Array.isArray(doc.commits) && doc.commits.length > MAX_COMMITS) {
    return fail("commits", "More than 50,000 commits.");
  }
  const commits = readCommits(doc.commits, errors);
  const sizes = readSizes(doc.sizes, errors);
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, snapshot: { generatedAt: doc.generated_at as string, commits, sizes } };
}

function readCommits(value: unknown, errors: FieldError[]): Commit[] {
  if (!Array.isArray(value)) {
    errors.push({ field: "commits", message: "Expected an array of commits." });
    return [];
  }
  const commits = value.map((raw, i) => readCommit(raw, `commits[${i}]`, errors));
  const seen = new Set<string>();
  return commits.filter((c) => !seen.has(c.hash) && seen.add(c.hash));
}

function readCommit(raw: unknown, at: string, errors: FieldError[]): Commit {
  const c: Json = isObject(raw) ? raw : {};
  if (typeof c.hash !== "string" || c.hash === "") {
    errors.push({ field: `${at}.hash`, message: "Missing commit hash." });
  }
  if (!isIsoDate(c.date)) errors.push(dateError(`${at}.date`));
  if (typeof c.author !== "string") {
    errors.push({ field: `${at}.author`, message: "Expected a string." });
  }
  const changes = Array.isArray(c.changes) ? c.changes : [];
  if (!Array.isArray(c.changes)) {
    errors.push({ field: `${at}.changes`, message: "Expected an array." });
  }
  return {
    hash: c.hash as string,
    date: c.date as string,
    author: c.author as string,
    changes: changes.map((ch, j) => readChange(ch, `${at}.changes[${j}]`, errors)),
  };
}

function readChange(raw: unknown, at: string, errors: FieldError[]): FileChange {
  const ch: Json = isObject(raw) ? raw : {};
  if (!isSafePath(ch.path)) errors.push(pathError(`${at}.path`));
  for (const key of ["added", "deleted"] as const) {
    if (!isCount(ch[key])) errors.push(countError(`${at}.${key}`));
  }
  return { path: ch.path as string, added: ch.added as number, deleted: ch.deleted as number };
}

function readSizes(value: unknown, errors: FieldError[]): Record<string, number> {
  if (!isObject(value)) {
    errors.push({ field: "sizes", message: "Expected an object of path → lines." });
    return {};
  }
  for (const [path, lines] of Object.entries(value)) {
    if (!isSafePath(path)) errors.push(pathError(`sizes[${path}]`));
    else if (!isCount(lines)) errors.push(countError(`sizes[${path}]`));
  }
  return value as Record<string, number>;
}

/** Relative, no `..` segment, no NUL, at most 1024 characters (W1 AC3). */
export function isSafePath(value: unknown): value is string {
  if (typeof value !== "string" || value === "" || value.length > MAX_PATH_LENGTH) return false;
  if (value.includes("\0")) return false;
  if (/^([/\\]|[A-Za-z]:)/.test(value)) return false;
  return !value.split(/[/\\]/).includes("..");
}

function byteLength(text: string): number {
  // UTF-8 never uses fewer bytes than UTF-16 code units, so skip encoding when it cannot fit.
  return text.length > MAX_BYTES ? text.length : new TextEncoder().encode(text).byteLength;
}

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isIsoDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function dateError(field: string): FieldError {
  return { field, message: "Expected a date as YYYY-MM-DD." };
}

function pathError(field: string): FieldError {
  return { field, message: "Unsafe path: must be relative, without '..' or NUL, ≤ 1024 chars." };
}

function countError(field: string): FieldError {
  return { field, message: "Expected a whole number ≥ 0." };
}

function fail(field: string, message: string): ParseResult {
  return { ok: false, errors: [{ field, message }] };
}
