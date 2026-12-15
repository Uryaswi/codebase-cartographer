/** W8: which tool calls the explain-risks agent may make. PURE. */
export type Decision = { allow: true } | { allow: false; reason: string };

export const READ_ONLY_TOOLS = ["Read", "Grep", "Glob"] as const;

/** Read-only tools, inside `repoRoot`, never a .env file (except .env.example). */
export function decideToolUse(
  tool: string,
  input: Record<string, unknown>,
  repoRoot: string,
): Decision {
  if (!(READ_ONLY_TOOLS as readonly string[]).includes(tool)) {
    return deny(`${tool} is not allowed: this agent is read-only (Read, Grep, Glob).`);
  }
  const target = tool === "Read" ? input.file_path : (input.path ?? ".");
  if (typeof target !== "string") return deny("A path is required.");
  if (!insideRepo(target, repoRoot)) return deny(`${target} is outside the repository.`);
  // Grep's `pattern` searches file CONTENTS; for Read/Glob the pattern names files.
  const pathLike = tool === "Grep" ? [target, input.glob] : [target, input.pattern];
  if (pathLike.some((p) => typeof p === "string" && touchesEnv(p))) {
    return deny(".env files may hold secrets and are never read.");
  }
  return { allow: true };
}

function deny(reason: string): Decision {
  return { allow: false, reason };
}

function insideRepo(path: string, root: string): boolean {
  if (path.split(/[/\\]/).includes("..")) return false;
  if (!path.startsWith("/") && !/^[A-Za-z]:/.test(path)) return true;
  const base = root.replace(/[/\\]+$/, "");
  return path === base || path.startsWith(`${base}/`);
}

function touchesEnv(path: string): boolean {
  const name = path.split(/[/\\]/).pop() ?? "";
  return /^\.env/i.test(name) && name.toLowerCase() !== ".env.example";
}
