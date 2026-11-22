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
