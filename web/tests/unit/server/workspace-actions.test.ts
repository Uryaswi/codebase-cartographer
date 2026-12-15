/**
 * W5 (#55, #56): workspace actions authorize first, stay inside the caller's
 * workspace, keep at least one Admin, and turn races into messages.
 * Session and Prisma client are mocked; the policy is real.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";

type Member = { id: string; userId: string; workspaceId: string; role: "ADMIN" | "MEMBER" };

const m = vi.hoisted(() => ({
  role: "ADMIN" as "ADMIN" | "MEMBER" | null,
  members: [] as Member[],
  users: [] as { id: string; name: string; email: string }[],
  writes: [] as string[],
  projectTaken: false,
  createError: null as unknown,
  txError: null as unknown,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  }),
}));
vi.mock("@/lib/auth/session", () => ({ requireUser: async () => ({ id: "me" }) }));
vi.mock("@/lib/db", () => {
  const membership = {
    findFirst: async ({ where }: { where: { id?: string; workspaceId?: string } }) => {
      if (where.id)
        return (
          m.members.find((x) => x.id === where.id && x.workspaceId === where.workspaceId) ?? null
        );
      return m.role && { role: m.role, workspace: { id: "w1", name: "W", slug: "w" } };
    },
    findUnique: async ({
      where,
    }: {
      where: { userId_workspaceId: { userId: string; workspaceId: string } };
    }) =>
      m.members.find(
        (x) =>
          x.userId === where.userId_workspaceId.userId &&
          x.workspaceId === where.userId_workspaceId.workspaceId,
      ) ?? null,
    count: async ({ where }: { where: { workspaceId: string; role: string } }) =>
      m.members.filter((x) => x.workspaceId === where.workspaceId && x.role === where.role).length,
    create: async () => {
      m.writes.push("membership.create");
    },
    update: async () => {
      m.writes.push("membership.update");
    },
    delete: async () => {
      m.writes.push("membership.delete");
    },
  };
  return {
    db: {
      membership,
      user: { findFirst: async () => m.users[0] ?? null },
      project: {
        findUnique: async () => (m.projectTaken ? { id: "p1" } : null),
        create: async () => {
          if (m.createError) throw m.createError;
          m.writes.push("project.create");
        },
      },
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
        if (m.txError) throw m.txError;
        return fn({ membership });
      },
    },
  };
});

const { addMember, createProject, updateMember } = await import("@/server/actions/workspaces");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("conflict", { code, clientVersion: "test" });
}

beforeEach(() => {
  m.role = "ADMIN";
  m.members = [
    { id: "m-me", userId: "me", workspaceId: "w1", role: "ADMIN" },
    { id: "m-bo", userId: "bo", workspaceId: "w1", role: "MEMBER" },
    { id: "m-other", userId: "zz", workspaceId: "w2", role: "MEMBER" },
  ];
  m.users = [];
  m.writes = [];
  m.projectTaken = false;
  m.createError = null;
  m.txError = null;
});

describe("authorization before any write", () => {
  it.each([
    ["MEMBER", "Only workspace Admins can do that."],
    [null, "Workspace not found."],
  ] as const)("role %s cannot manage members or create projects", async (role, message) => {
    m.role = role;
    expect((await updateMember("w", "m-bo", {}, form({ role: "ADMIN" }))).error).toBe(message);
    expect((await addMember("w", {}, form({ email: "x@example.com" }))).error).toBe(message);
    expect((await createProject("w", {}, form({ name: "P" }))).error).toBe(message);
    expect(m.writes).toEqual([]);
  });
});

describe("updateMember", () => {
  it("cannot touch a membership from another workspace (no IDOR)", async () => {
    const result = await updateMember("w", "m-other", {}, form({ role: "REMOVE" }));
    expect(result.error).toBe("Member not found.");
    expect(m.writes).toEqual([]);
  });

  it.each(["MEMBER", "REMOVE"])("rejects %s for the last Admin (W5 AC3)", async (role) => {
    const result = await updateMember("w", "m-me", {}, form({ role }));
    expect(result.error).toBe("A workspace needs at least one Admin.");
    expect(m.writes).toEqual([]);
  });

  it.each(["", "OWNER", "admin"])(
    "rejects an unknown role value %j instead of deleting",
    async (role) => {
      expect((await updateMember("w", "m-bo", {}, form({ role }))).error).toBe("Choose a role.");
      expect(m.writes).toEqual([]);
    },
  );

  it("promotes and removes within the workspace", async () => {
    expect((await updateMember("w", "m-bo", {}, form({ role: "ADMIN" }))).message).toBe(
      "Role updated.",
    );
    expect((await updateMember("w", "m-bo", {}, form({ role: "REMOVE" }))).message).toBe(
      "Member removed.",
    );
    expect(m.writes).toEqual(["membership.update", "membership.delete"]);
  });

  it("turns a serialization conflict into a retry message", async () => {
    m.txError = prismaError("P2034");
    expect((await updateMember("w", "m-bo", {}, form({ role: "ADMIN" }))).error).toMatch(
      /try again/,
    );
  });
});

describe("addMember", () => {
  it("needs a user who has signed in", async () => {
    expect((await addMember("w", {}, form({ email: "new@example.com" }))).error).toMatch(
      /signed in yet/,
    );
  });

  it("says when the person is already a member instead of claiming success", async () => {
    m.users = [{ id: "bo", name: "Bo", email: "bo@example.com" }];
    const result = await addMember("w", {}, form({ email: "bo@example.com", role: "ADMIN" }));
    expect(result.error).toMatch(/already a member/);
    expect(m.writes).toEqual([]);
  });

  it("adds a signed-in user with the chosen role", async () => {
    m.users = [{ id: "cy", name: "Cy", email: "cy@example.com" }];
    const result = await addMember("w", {}, form({ email: "CY@example.com", role: "ADMIN" }));
    expect(result.message).toBe("Added Cy as Admin.");
    expect(m.writes).toEqual(["membership.create"]);
  });
});

describe("createProject", () => {
  it("rejects a duplicate slug", async () => {
    m.projectTaken = true;
    expect((await createProject("w", {}, form({ name: "Payments" }))).error).toMatch(
      /already exists/,
    );
  });

  it("turns a racing unique-constraint error (P2002) into the same message", async () => {
    m.createError = prismaError("P2002");
    expect((await createProject("w", {}, form({ name: "Payments" }))).error).toMatch(
      /already exists/,
    );
  });

  it("validates the name length", async () => {
    expect((await createProject("w", {}, form({ name: " " }))).error).toMatch(/1–80/);
  });

  it("redirects to the new project", async () => {
    await expect(createProject("w", {}, form({ name: "Payments" }))).rejects.toThrow(
      "REDIRECT /w/w/payments",
    );
  });
});
