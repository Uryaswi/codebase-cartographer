/** Shapes shared by the analyses; match a parsed carto-export/1 snapshot. */
export type FileChange = { path: string; added: number; deleted: number };
export type Commit = { hash: string; date: string; author: string; changes: FileChange[] };
