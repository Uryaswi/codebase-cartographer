import { describe, expect, it } from "vitest";

import { UnauthenticatedError, userFromSession } from "@/lib/auth/guard";

describe("userFromSession", () => {
  it("returns the user of a valid session", () => {
    const user = userFromSession({ user: { id: "u1", name: "Ada", email: "ada@example.test" } });
    expect(user).toEqual({ id: "u1", name: "Ada", email: "ada@example.test" });
  });

  it.each([
    ["no session", null],
    ["undefined session", undefined],
    ["session without user", {}],
    ["user without id", { user: { name: "Ada" } }],
    ["user with empty id", { user: { id: "" } }],
  ])("throws UnauthenticatedError for %s", (_label, session) => {
    expect(() => userFromSession(session)).toThrow(UnauthenticatedError);
  });
});
