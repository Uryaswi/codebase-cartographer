/**
 * W8 (#90): the explain agent may call only these three metrics tools (served
 * in-process by scripts/explain-risks.ts). No file, shell or web tools: the agent
 * never sees source code. Checked in a PreToolUse hook, so it applies to every call. PURE.
 */
export const EXPLAIN_SERVER = "carto";
export const EXPLAIN_TOOL_NAMES = [
  "get_hotspot",
  "get_coupling_pair",
  "get_history_summary",
] as const;
export const EXPLAIN_TOOLS = EXPLAIN_TOOL_NAMES.map((name) => `mcp__${EXPLAIN_SERVER}__${name}`);

export type Decision = { allow: true } | { allow: false; reason: string };

export function decideToolUse(tool: string): Decision {
  if (EXPLAIN_TOOLS.includes(tool)) return { allow: true };
  return { allow: false, reason: `${tool} is not allowed: only ${EXPLAIN_TOOLS.join(", ")}.` };
}
