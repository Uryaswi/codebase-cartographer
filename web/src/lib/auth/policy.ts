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

const MEMBER_ACTIONS: ReadonlySet<Action> = new Set<Action>([
  "view",
  "compare",
  "file:claim",
  "note:write",
  "risk:explain",
]);

export function can(role: Role, action: Action): boolean {
  return role === "ADMIN" || MEMBER_ACTIONS.has(action);
}

/** W5 AC2: no membership → NotFound (never reveal the workspace exists). */
export function authorize(role: Role | null, action: Action): void {
  if (role === null) throw new NotFoundError("Not found");
  if (!can(role, action)) throw new ForbiddenError(`Role ${role} may not ${action}`);
}

/** W5 AC3: would changing `target` to `newRole` (null = remove) leave no Admin? */
export function leavesNoAdmin(adminCount: number, target: Role, newRole: Role | null): boolean {
  return target === "ADMIN" && newRole !== "ADMIN" && adminCount <= 1;
}
