"""Build the carto-export/1 document (pure: commits and sizes in, dict out)."""

from collections.abc import Mapping, Sequence
from fnmatch import fnmatch

from cartographer.models import Commit, FileChange

SCHEMA = "carto-export/1"


def build_export(
    commits: list[Commit],
    sizes: Mapping[str, int],
    *,
    generated_at: str,
    exclude: Sequence[str] = (),
) -> dict:
    """carto-export/1: schema id, ISO generation date, commits, current sizes."""
    return {
        "schema": SCHEMA,
        "generated_at": generated_at,
        "commits": [_commit_dict(commit, exclude) for commit in commits],
        "sizes": {p: n for p, n in sizes.items() if not _is_excluded(p, exclude)},
    }


def _commit_dict(commit: Commit, exclude: Sequence[str]) -> dict:
    return {
        "hash": commit.hash,
        "date": commit.date.isoformat(),
        "author": commit.author,
        "changes": [
            _change_dict(change)
            for change in commit.changes
            if not _is_excluded(change.path, exclude)
        ],
    }


def _change_dict(change: FileChange) -> dict:
    return {"path": change.path, "added": change.added, "deleted": change.deleted}


def _is_excluded(path: str, patterns: Sequence[str]) -> bool:
    return any(fnmatch(path, pattern) for pattern in patterns)
