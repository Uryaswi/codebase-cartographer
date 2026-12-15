"""Build the carto-export/1 document (pure: commits and sizes in, dict out)."""

from collections.abc import Mapping, Sequence
from dataclasses import replace

from cartographer.analysis.globs import is_excluded
from cartographer.models import Commit, FileChange

SCHEMA = "carto-export/1"


def build_export(
    commits: list[Commit],
    sizes: Mapping[str, int],
    *,
    generated_at: str,
    exclude: Sequence[str] = (),
    anonymize: bool = False,
) -> dict:
    """carto-export/1: schema id, ISO generation date, commits, current sizes."""
    if anonymize:
        commits = _anonymized(commits)
    return {
        "schema": SCHEMA,
        "generated_at": generated_at,
        "commits": [_commit_dict(commit, exclude) for commit in commits],
        "sizes": {p: n for p, n in sizes.items() if not is_excluded(p, exclude)},
    }


def _commit_dict(commit: Commit, exclude: Sequence[str]) -> dict:
    return {
        "hash": commit.hash,
        "date": commit.date.isoformat(),
        "author": commit.author,
        "changes": [
            _change_dict(change)
            for change in commit.changes
            if not is_excluded(change.path, exclude)
        ],
    }


def _change_dict(change: FileChange) -> dict:
    return {"path": change.path, "added": change.added, "deleted": change.deleted}


def _anonymized(commits: list[Commit]) -> list[Commit]:
    """Authors become author-<n>, numbered by first appearance, oldest commit first."""
    aliases: dict[str, str] = {}
    for commit in reversed(commits):
        aliases.setdefault(commit.author, f"author-{len(aliases) + 1}")
    return [replace(commit, author=aliases[commit.author]) for commit in commits]
