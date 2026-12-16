/**
 * W5 AC4 (#55): server actions call requireRole() before any DB write.
 * The session and Prisma client are mocked; the policy and parser are real.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: { id: "u1", name: "Grace", email: "g@example.com" } as { id: string } | null,
  role: "MEMBER" as "ADMIN" | "MEMBER" | null,
  snapshotCreate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));
vi.mock("@/lib/auth/session", async () => {
  const { UnauthenticatedError } = await import("@/lib/auth/guard");
  return {
    requireUser: async () => {
      if (!mocks.user) throw new UnauthenticatedError();
      return mocks.user;
    },
  };
});
vi.mock("@/lib/db", () => ({
  db: {
    membership: {
      findFirst: async () =>
        mocks.role && { role: mocks.role, workspace: { id: "w1", name: "W", slug: "w" } },
    },
    project: { findUnique: async () => ({ id: "p1" }) },
    snapshot: { create: mocks.snapshotCreate },
  },
}));

const { uploadSnapshot } = await import("@/server/actions/snapshots");

function form(content: string): FormData {
  const data = new FormData();
  data.set("file", new File([content], "snapshot.json", { type: "application/json" }));
  return data;
}

const VALID = JSON.stringify({
  schema: "carto-export/1",
  generated_at: "2026-12-15",
  commits: [
    {
      hash: "a1",
      date: "2026-12-01",
      author: "author-1",
      changes: [{ path: "a.py", added: 1, deleted: 0 }],
    },
  ],
  sizes: { "a.py": 1 },
});

describe("uploadSnapshot authorization (#55)", () => {
  beforeEach(() => {
    mocks.snapshotCreate.mockReset();
    mocks.user = { id: "u1" };
  });

  it("rejects a Member before touching the database", async () => {
    mocks.role = "MEMBER";
    const result = await uploadSnapshot("w", "p", {}, form(VALID));
    expect(result.error).toMatch(/Only workspace Admins/);
    expect(mocks.snapshotCreate).not.toHaveBeenCalled();
  });

  it("treats a non-member like a missing project (no existence leak)", async () => {
    mocks.role = null;
    const result = await uploadSnapshot("w", "p", {}, form(VALID));
    expect(result.error).toBe("Project not found.");
    expect(mocks.snapshotCreate).not.toHaveBeenCalled();
  });

  it("rejects an anonymous request", async () => {
    mocks.user = null;
    await expect(uploadSnapshot("w", "p", {}, form(VALID))).rejects.toThrow("Not signed in");
    expect(mocks.snapshotCreate).not.toHaveBeenCalled();
  });

  it("returns field-specific errors for an invalid snapshot and writes nothing", async () => {
    mocks.role = "ADMIN";
    const result = await uploadSnapshot("w", "p", {}, form('{"schema":"nope"}'));
    expect(result.fieldErrors?.map((e) => e.field)).toContain("schema");
    expect(mocks.snapshotCreate).not.toHaveBeenCalled();
  });

  it("stores a valid snapshot for an Admin", async () => {
    mocks.role = "ADMIN";
    const result = await uploadSnapshot("w", "p", {}, form(VALID));
    expect(result.message).toBe("Uploaded 1 commits.");
    expect(mocks.snapshotCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ projectId: "p1", uploadedById: "u1", commitCount: 1 }),
    });
  });
});
