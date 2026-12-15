/**
 * Parse and validate an uploaded `carto-export/1` document (W1). PURE: text in,
 * result out. No DB, no fetch, no clock.
 */

export type FileChange = { path: string; added: number; deleted: number };
export type Commit = { hash: string; date: string; author: string; changes: FileChange[] };
export type Snapshot = { generatedAt: string; commits: Commit[]; sizes: Record<string, number> };
export type FieldError = { field: string; message: string };
export type ParseResult = { ok: true; snapshot: Snapshot } | { ok: false; errors: FieldError[] };

export function parseSnapshot(text: string): ParseResult {
  void text;
  return { ok: false, errors: [] };
}
