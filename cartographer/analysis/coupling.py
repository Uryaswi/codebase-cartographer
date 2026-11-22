"""Change coupling analysis (PRD F3). Pure: list[Commit] in, results out."""

from collections import Counter
from collections.abc import Sequence
from dataclasses import replace
from fnmatch import fnmatch
from itertools import combinations

from cartographer.models import Commit, CouplingResult


def analyze_coupling(
    commits: list[Commit],
    *,
    min_shared: int = 3,
    min_degree: int = 30,
    max_changeset_size: int = 30,
    exclude: Sequence[str] = (),
) -> list[CouplingResult]:
    eligible = _eligible_commits(commits, max_changeset_size, exclude)
    revs, shared = _count_revisions_and_pairs(eligible)
    results = [
        _to_result(a, b, count, revs)
        for (a, b), count in shared.items()
        if count >= min_shared
    ]
    strong = [r for r in results if r.degree >= min_degree]
    return sorted(strong, key=_strongest_first)


def _to_result(a: str, b: str, shared: int, revs: Counter[str]) -> CouplingResult:
    return CouplingResult(
        file_a=a,
        file_b=b,
        shared=shared,
        revs_a=revs[a],
        revs_b=revs[b],
        degree=_degree(shared, revs[a], revs[b]),
        cross_module=_module_of(a) != _module_of(b),
    )


def _module_of(path: str) -> str:
    """Top-level directory of a path; files at the repository root are "."."""
    head, sep, _ = path.partition("/")
    return head if sep else "."


def _strongest_first(result: CouplingResult) -> tuple[int, int, str, str]:
    """Sort key: degree desc, shared desc, then file_a and file_b asc."""
    return (-result.degree, -result.shared, result.file_a, result.file_b)


def _eligible_commits(
    commits: list[Commit], max_changeset_size: int, exclude: Sequence[str]
) -> list[Commit]:
    """Strip excluded files, then drop bulk commits (reformatting, mass renames)."""
    kept = (_without_excluded(commit, exclude) for commit in commits)
    return [commit for commit in kept if len(commit.changes) <= max_changeset_size]


def _without_excluded(commit: Commit, exclude: Sequence[str]) -> Commit:
    changes = tuple(c for c in commit.changes if not _is_excluded(c.path, exclude))
    return replace(commit, changes=changes)


def _is_excluded(path: str, patterns: Sequence[str]) -> bool:
    return any(fnmatch(path, pattern) for pattern in patterns)


def _count_revisions_and_pairs(
    commits: list[Commit],
) -> tuple[Counter[str], Counter[tuple[str, str]]]:
    """Per-file revisions and per-pair shared commits (pairs sorted a < b)."""
    revs: Counter[str] = Counter()
    shared: Counter[tuple[str, str]] = Counter()
    for commit in commits:
        paths = sorted({change.path for change in commit.changes})
        revs.update(paths)
        shared.update(combinations(paths, 2))
    return revs, shared


def _degree(shared: int, revs_a: int, revs_b: int) -> int:
    """Shared commits as an integer percent of the average revisions, rounded down."""
    return (200 * shared) // (revs_a + revs_b)
