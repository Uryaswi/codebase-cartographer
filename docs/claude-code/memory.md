# Claude Code auto-memory (#78)

Claude Code keeps a per-project memory directory, outside the repo, under
`~/.claude/projects/<project>/memory/`. Each memory is one Markdown file with frontmatter (name,
description, type), and `MEMORY.md` is an index that loads into every new session. Memory holds
what the repo itself does not record: decisions, preferences and context. It complements
`CLAUDE.md`, which records conventions everyone shares.

## What memory stored for this project (Grace's machine)

| Memory | Type | What it says (summary) | Written |
|---|---|---|---|
| `p3-project-context.md` | project | Team, repos (original + fork), deadline in PST (the machine clock is UTC+8), rubric-first goal, Vercel URL; "never write standups or sprint notes on Uryaswi's behalf" | 2026-12-15, updated when the solo/fork decision was made |
| `no-claude-coauthor-trailer.md` | feedback | Commits carry **no** `Co-Authored-By: Claude` trailer; AI disclosure goes in the PR body | 2026-12-15, after Grace's correction |
| `tdd-criterion-v3-reminder.md` | project | Remind Grace to iterate `/tdd-criterion` to a v3 for Vitest/TS when the first web TDD issue starts | 2026-12-15 |
| `p3-standing-commit-permission.md` | feedback | Until the deadline, Claude may commit to feature branches without asking each time; pushes stay with Grace | 2026-12-15 ~12:45 PST |

`MEMORY.md` index (verbatim):

```
- [P3 project context](p3-project-context.md) — team, repo, 12/15 PST deadline, rubric-first goal, Uryaswi owns issue plan
- [tdd-criterion v3 reminder](tdd-criterion-v3-reminder.md) — remind Grace to add web/Vitest v3 when first TS TDD issue starts
- [No Claude co-author trailer](no-claude-coauthor-trailer.md) — commits carry no AI attribution; disclosure goes in PR body
- [P3 standing commit permission](p3-standing-commit-permission.md) — commit to feature branches freely until 12/15 11:59pm PST; pushes stay Grace's
```

## Evidence 1: a correction written once, recalled after context resets

Excerpt from `no-claude-coauthor-trailer.md` (written when Grace corrected a commit message):

```markdown
Do not add a `Co-Authored-By: Claude ...` trailer, or any other AI attribution line, to commit
messages in this project. This overrides the default commit attribution.

**Why:** Grace asked on 2026-12-15 that her commits carry no Claude co-author line. ...
**How to apply:** write commit messages with no trailer. Keep the % AI-generated, tool and
human-review disclosure in the PR template, because the rubric requires it there.
```

**Recall:** the conversation was compacted (summarized) more than once on 2026-12-15. After each
compaction, Claude Code's default instructions again asked for a `Co-Authored-By` trailer. The
memory won every time. You can check this: no commit by `shanmeng` in `git log` has an AI trailer,
and every fork PR body has the AI-disclosure section instead:

```bash
git log --author=shanmeng --format=%B | grep -ci "co-authored-by"   # → 0
```

## Evidence 2: the PST deadline and "don't write for Uryaswi" shaped the plan

`p3-project-context.md` records that the local clock is UTC+8 and the deadline is
`2026-12-15 11:59pm PST`. Every time check in the later sessions used
`TZ=America/Los_Angeles date`. The session logs carry PST timestamps for the same reason (for
example `docs/session-logs/p3-create-pr-v1-run1.txt`: "2026-12-15 12:04 PST").

The same memory's rule "never write standups or sprint notes on Uryaswi's behalf" is why
`docs/sprints/` and `docs/standups/` contain only Grace's entries. Uryaswi's sections are
explicitly left for her.

## Evidence 3: a standing permission scoped to the deadline

`p3-standing-commit-permission.md` turns one chat answer ("都允许", "allow all") into a rule with
an expiry: commit freely to feature branches until 11:59pm PST, then go back to asking first.
The root `CLAUDE.md` still says "Don't commit unless I ask", and the memory records the
exception and why it exists, so the next session doesn't have to guess which rule applies.

## Memory vs CLAUDE.md: what goes where
- **CLAUDE.md (in git, shared):** stack, commands, architecture rules, TDD workflow, hooks, the
  OWASP section. Everything a teammate's Claude must follow.
- **Auto-memory (local, personal):** decisions and preferences of this developer and this moment,
  such as deadline logistics, corrections, and reminders. Facts Claude can read from the code or
  `git log` are never saved to memory.

## Partner evidence
The issue asks for evidence from both partners. Uryaswi was unreachable on the final day (see
[sprint 2](../sprints/sprint-2.md)), so this document has Grace's memory only. Uryaswi can add
her own section with excerpts from her machine.
