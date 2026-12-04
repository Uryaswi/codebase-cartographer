# HW5 Retrospective — Extending Claude Code on Codebase Cartographer

**Deliverables at a glance**
- Skill: `.claude/skills/tdd-criterion/SKILL.md` (v2, live),
  `versions/SKILL.v1.md` (v1), `CHANGELOG.md` (v1 → v2 diff and reasons)
- Real tasks: F4 AC1 with v1 (`docs/session-logs/hw5-skill-v1-run-F4-AC1.txt`),
  F4 AC2 with v2 driven from GitHub issue #23 through the MCP
  (`docs/session-logs/hw5-mcp-demo-F4-AC2.md`)
- MCP: GitHub MCP server, set up in `docs/mcp-setup.md` and `.mcp.json`

## 1. How did the custom skill change my workflow?
In HW4 I built F3 with strict TDD, and every acceptance criterion took the
same long prompt: read the AC, write only failing tests, run them, show the
failure, commit with this exact message, then GREEN, then REFACTOR. The rules
sat in CLAUDE.md, but I still had to restate the order each time, and
mistakes slipped through. `/tdd-criterion F4 AC1` packs that whole ritual into
one command. Each step now ends with the right commit, the right message
format and a saved log.

Writing v1 and then using it on a real criterion taught me more than writing
it did. v1 looked complete, but following it literally on F4 AC1 exposed eight
gaps (see `CHANGELOG.md`). The most important was a **weak RED**: the new
module did not exist yet, so the "failing test" was an `ImportError` at
collection. pytest stopped before running the other 63 tests, and nothing
proved the new tests failed for a behavioral reason. v2 defines a valid RED as
an assertion failure with the full suite still running, and it allows an
interface stub with no logic. Other fixes: a lint and format gate before every
commit (CI checks both, v1 never ran them), a rule to read *later* acceptance
criteria so early tests don't depend on defaults that a later AC changes, an
explicit feature → module map, commit identity rules, and a log file for every
run.

What became easier:
- **Starting a criterion**: one command instead of a paragraph of rules.
- **Consistency**: commit messages, staging only the step's files, and the
  test → lint → commit order are the same every time.
- **Evidence**: every run leaves a session log, which used to be a manual
  copy-paste job.
- **Safety**: the "Never" section (no logic in RED, never edit old tests,
  never push) travels with the workflow instead of depending on my memory.

## 2. What did MCP integration enable that wasn't possible before?
Before the MCP, GitHub was a separate world. Work items were issues, but
getting one into Claude meant copying the issue text into the prompt, or
having Claude run `gh issue view` and parse plain text. Neither fits into a
skill cleanly: copy-paste needs me in the loop, and `gh` output is untyped and
easy to misread. I set up the GitHub MCP server with `claude mcp add`
(`docs/mcp-setup.md`). Claude now gets about 46 typed GitHub tools, and the
skill can take an **issue number** as its input.

The demo (`docs/session-logs/hw5-mcp-demo-F4-AC2.md`) was a complete task with
no human in the loop. A fresh headless session ran `/tdd-criterion #23`.
Claude called `mcp__github__issue_read` to fetch issue #23, found that it
names F4 AC2, read the PRD, and wrote assertion-failing RED tests. It then
made GREEN and REFACTOR commits linked back with `Refs #23`. That is the path
from tracker to tested code with no copy-paste, and it is what makes
"pick an issue, run one command" possible.

The MCP also made me think harder about permissions. The server exposes
write tools (`issue_write`, `merge_pull_request`, `delete_repository`), so
the demo allowed **only read tools** in `--allowedTools`, and the token
lives in local scope (`~/.claude.json`) or in an environment variable, never
in the repo. The committed `.mcp.json` references `${GITHUB_PERSONAL_ACCESS_TOKEN}`,
so a teammate can reproduce the setup without me sharing a secret.

One honest limitation: MCP tools load at session start, so the server could
not be used in the session that added it. The demo needed a new (headless)
session. The run also exposed a skill problem rather than an MCP one: v2's
logging step pushed Claude toward compound shell commands, which headless
permissions denied 5 times. That is the first change on the v3 list.

## 3. What would I build next?
- **A hook for the RED rule.** A `PreToolUse` hook on `Bash(git commit*)`
  that, for any `test(...): RED` commit, runs pytest and blocks the commit
  unless at least one test fails on an assertion. Right now the skill only
  *asks* for a valid RED. A hook would *enforce* it in code.
- **A `PostToolUse` lint hook** that runs `ruff format` on edited Python
  files, so the format gate can never be forgotten.
- **A reviewer sub-agent** (`.claude/agents/architecture-reviewer.md`) with
  read-only tools. After GREEN it would check the diff against the CLAUDE.md
  architecture rules (pure `analysis/`, `subprocess` only in `gitlog.py`,
  integer math, deterministic tie-breakers) without bias from the context of
  the session that wrote the code.
- **More skills**: `/release-notes` to turn Conventional Commits into a
  changelog, and `/run-demo <repo>` to run every `carto` command on a real
  repository and save the output.
- **Closing the loop with GitHub**: once I trust it, let the skill post the
  RED, GREEN and REFACTOR hashes as an issue comment through the MCP (now only
  offered, never done unasked).
