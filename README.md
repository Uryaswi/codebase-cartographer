# Codebase Cartographer

Mine git history to find hidden risk: **hotspots** (large, frequently changed files)
and **change coupling** (files that keep changing together, ⚠ when across modules).
Standard library only; Python 3.12+.

```bash
pip install -e ".[dev]"
carto summary   [--repo PATH]
carto hotspots  [--repo PATH] [--top N] [--exclude GLOB ...] [--json]
carto coupling  [--repo PATH] [--min-shared N] [--min-degree PCT]
                [--max-changeset N] [--exclude GLOB ...] [--json]
```

Example on `psf/requests` (excerpt):

```
$ carto coupling --repo requests --exclude "*.md" "*.rst" "docs/*" "debian/*" "requests/packages/*" --min-shared 5
FILE A                                 FILE B                           SHARED  DEGREE
src/requests/__init__.py               src/requests/help.py                  5     71%
Pipfile                                Pipfile.lock                         14     65%
pyproject.toml                         src/requests/__init__.py              7     56%  ⚠
```

Known limitation: history isn't followed across renames (`git log` without `--follow`),
so a moved file's earlier commits are counted under its old, now-deleted path.

Docs: [PRD](docs/PRD.md) · [Architecture](docs/architecture.md) ·
[Reflection](docs/REFLECTION.md) · [Annotated session log](docs/session-logs/annotated-session-log.md)

## Claude Code extensions (HW5)
- **Skill `/tdd-criterion`** ([SKILL.md](.claude/skills/tdd-criterion/SKILL.md),
  [v1](.claude/skills/tdd-criterion/versions/SKILL.v1.md),
  [v1 → v2 changelog](.claude/skills/tdd-criterion/CHANGELOG.md)): implements one PRD
  acceptance criterion or GitHub issue with strict RED → GREEN → REFACTOR.
  Usage: `/tdd-criterion F4 AC3` or `/tdd-criterion #24`.
- **GitHub MCP**: [setup and reproduction](docs/mcp-setup.md), with a token-free [`.mcp.json`](.mcp.json).
- Evidence: [v1 run (F4 AC1)](docs/session-logs/hw5-skill-v1-run-F4-AC1.txt) ·
  [v2 run (F4 AC2)](docs/session-logs/hw5-F4-AC2.txt) ·
  [MCP demo transcript](docs/session-logs/hw5-mcp-demo-F4-AC2.md) ·
  [Retrospective](docs/HW5_RETROSPECTIVE.md)
