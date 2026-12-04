# /tdd-criterion — changelog

`SKILL.md` is the live version (v2). `versions/SKILL.v1.md` is the original.

## v1 (commit a59b166)
A bare outline: read the AC, then RED / GREEN / REFACTOR with one commit each.
Tested on real task 1: **F4 AC1** (author statistics). The run log is in
`docs/session-logs/hw5-skill-v1-run-F4-AC1.txt`.

## v2: what changed and why
Every change answers a problem seen in the v1 run.

| # | Problem in v1 run | v2 change |
|---|---|---|
| 1 | RED was a collection-time `ImportError`. pytest stopped and the 63 existing tests never ran | Defines a valid RED as an assertion failure with the suite still running. Allows an interface stub (dataclass + signature returning `[]`) and nothing more |
| 2 | ruff never run, though CI checks lint and format | GREEN and REFACTOR must pass `ruff check` and `ruff format --check` before committing |
| 3 | The "use make_commit" hint did not fit F4, which needs authors | Reuse the file's helper, extending it only for missing fields |
| 4 | AC1 tests could have broken once AC3 changed the defaults | Read the later ACs and pass permissive options explicitly |
| 5 | `<area>` was guessed | Explicit map: F2→hotspots, F3→coupling, F4→knowledge |
| 6 | No commit identity rule. The user wants commits under their name only | No attribution trailers; `Refs #n`; stage paths only |
| 7 | No saved evidence | Appends each step to `docs/session-logs/hw5-<F>-<AC>.txt` |
| 8 | Could not take a GitHub issue | Accepts `#n` and reads it via the GitHub MCP, with `gh` as fallback |
| + | Hidden failure modes | Stop if new tests pass at RED; skip a REFACTOR that would only be cosmetic |

Tested on real task 2: **F4 AC2** (top-author tie-break). Run log:
`docs/session-logs/hw5-F4-AC2.txt`.

### v2 result on real task 2
- It read issue #23 through `mcp__github__issue_read` and resolved it to F4 AC2.
- RED was valid (2 assertion failures, 69 passed), followed by GREEN and REFACTOR, with
  ruff clean at each step. Commits `29f25ac`, `213b9ac`, `0acc046`, all `Refs #23`.
- **Remaining friction → v3 candidate:** 5 Bash calls were denied in headless
  mode because the logging instruction led Claude into compound shell commands
  (`source`, `{ …; } > log`, `| tee`). v3 should say: run each check as a plain
  command (`pytest -q`, `ruff check .`) and write the log with the Write/Edit
  tools, not with shell redirection.
