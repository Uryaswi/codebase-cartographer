/** W5 role policy (pure). Admin manages; Member reads and collaborates. */

export type Role = "ADMIN" | "MEMBER";
export type Action =
  | "workspace:manage"
  | "project:create"
  | "member:manage"
  | "snapshot:upload"
  | "snapshot:delete"
  | "settings:edit"
  | "view"
  | "compare"
  | "file:claim"
  | "note:write"
  | "risk:explain";

export class NotFoundError extends Error {}
export class ForbiddenError extends Error {}

export function can(role: Role, action: Action): boolean {
  void role;
  void action;
  return false;
}

/** W5 AC2: no membership → NotFound (never reveal the workspace exists). */
export function authorize(role: Role | null, action: Action): void {
  void role;
  void action;
}

/** W5 AC3: may this change leave the workspace with no Admin? */
export function leavesNoAdmin(adminCount: number, target: Role, newRole: Role | null): boolean {
  void adminCount;
  void target;
  void newRole;
  return false;
}
