export function validDoc(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schema: "carto-export/1",
    generated_at: "2026-12-15",
    commits: [
      {
        hash: "bbb2222",
        date: "2026-01-02",
        author: "author-2",
        changes: [
          { path: "web/app.ts", added: 2, deleted: 1 },
          { path: "a.py", added: 5, deleted: 0 },
        ],
      },
      {
        hash: "aaa1111",
        date: "2026-01-01",
        author: "author-1",
        changes: [{ path: "a.py", added: 1, deleted: 0 }],
      },
    ],
    sizes: { "a.py": 10, "web/app.ts": 3 },
    ...overrides,
  };
}

export const text = (doc: unknown): string => JSON.stringify(doc);
