// Fails when a SARIF file has a finding at or above a CodeQL security-severity
// threshold (default 7.0 = "high"; 9.0+ is "critical"). Used by security.yml (#86).
// Usage: node sarif-gate.mjs <file-or-directory> [threshold]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const [target, thresholdArg = "7.0"] = process.argv.slice(2);
const threshold = Number(thresholdArg);

const files = statSync(target).isDirectory()
  ? readdirSync(target).filter((f) => f.endsWith(".sarif")).map((f) => join(target, f))
  : [target];

const blocking = [];
for (const file of files) {
  for (const run of JSON.parse(readFileSync(file, "utf8")).runs ?? []) {
    const components = [run.tool.driver, ...(run.tool.extensions ?? [])];
    const severity = new Map(
      components.flatMap((c) => c.rules ?? []).map((r) => [r.id, Number(r.properties?.["security-severity"] ?? 0)]),
    );
    for (const result of run.results ?? []) {
      const score = severity.get(result.ruleId) ?? 0;
      if (score >= threshold) {
        const loc = result.locations?.[0]?.physicalLocation;
        blocking.push(`${score.toFixed(1)}  ${result.ruleId}  ${loc?.artifactLocation?.uri}:${loc?.region?.startLine}`);
      }
    }
  }
}

console.log(`${files.length} SARIF file(s); ${blocking.length} finding(s) with security-severity >= ${threshold}`);
for (const line of blocking) console.log(line);
process.exit(blocking.length > 0 ? 1 : 0);
