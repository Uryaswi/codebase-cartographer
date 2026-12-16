import { describe, expect, it } from "vitest";

import {
  type Action,
  authorize,
  can,
  ForbiddenError,
  leavesNoAdmin,
  NotFoundError,
} from "@/lib/auth/policy";

const ADMIN_ONLY: Action[] = [
  "workspace:manage",
  "project:create",
  "member:manage",
  "snapshot:upload",
  "snapshot:delete",
  "settings:edit",
];
const EVERYONE: Action[] = ["view", "compare", "file:claim", "note:write", "risk:explain"];

describe("W5 AC1: can(role, action) follows the role table", () => {
  it.each(ADMIN_ONLY)("only Admin may %s", (action) => {
    expect(can("ADMIN", action)).toBe(true);
    expect(can("MEMBER", action)).toBe(false);
  });

  it.each(EVERYONE)("Admin and Member may %s", (action) => {
    expect(can("ADMIN", action)).toBe(true);
    expect(can("MEMBER", action)).toBe(true);
  });
});

describe("W5 AC2 (security): non-members get 404 on every action", () => {
  it.each([...ADMIN_ONLY, ...EVERYONE])("no membership → NotFound for %s", (action) => {
    expect(() => authorize(null, action)).toThrow(NotFoundError);
  });

  it("a Member doing an Admin action is Forbidden, not NotFound", () => {
    expect(() => authorize("MEMBER", "snapshot:upload")).toThrow(ForbiddenError);
  });

  it("allowed actions do not throw", () => {
    expect(() => authorize("MEMBER", "view")).not.toThrow();
    expect(() => authorize("ADMIN", "snapshot:upload")).not.toThrow();
  });
});

describe("W5 AC3 (security): last Admin cannot be removed or demoted", () => {
  it("blocks removing or demoting the only Admin", () => {
    expect(leavesNoAdmin(1, "ADMIN", null)).toBe(true);
    expect(leavesNoAdmin(1, "ADMIN", "MEMBER")).toBe(true);
  });

  it("allows it when another Admin remains", () => {
    expect(leavesNoAdmin(2, "ADMIN", null)).toBe(false);
    expect(leavesNoAdmin(2, "ADMIN", "MEMBER")).toBe(false);
  });

  it("never blocks changes to Members or keeping an Admin an Admin", () => {
    expect(leavesNoAdmin(1, "MEMBER", null)).toBe(false);
    expect(leavesNoAdmin(1, "ADMIN", "ADMIN")).toBe(false);
  });
});

describe("authorize error messages (added after mutation testing)", () => {
  it("a non-member gets a generic Not found, a Member gets the denied action", () => {
    expect(() => authorize(null, "view")).toThrow(/^Not found$/);
    expect(() => authorize("MEMBER", "snapshot:upload")).toThrow(
      "Role MEMBER may not snapshot:upload",
    );
  });
});
