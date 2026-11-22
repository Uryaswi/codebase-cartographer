"""Change coupling analysis (PRD F3). Pure: list[Commit] in, results out."""

from collections import Counter
from collections.abc import Sequence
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
    eligible = _eligible_commits(commits, max_changeset_size)
    revs, shared = _count_revisions_and_pairs(eligible)
    results = [
        CouplingResult(
            file_a=a,
            file_b=b,
            shared=count,
            revs_a=revs[a],
            revs_b=revs[b],
            degree=_degree(count, revs[a], revs[b]),
            cross_module=False,
        )
        for (a, b), count in shared.items()
    ]
    results = [r for r in results if r.shared >= min_shared and r.degree >= min_degree]
    results.sort(key=lambda r: (-r.degree, -r.shared, r.file_a, r.file_b))
    return results


def _eligible_commits(commits: list[Commit], max_changeset_size: int) -> list[Commit]:
    """Drop bulk commits (reformatting, mass renames) that imply no real coupling."""
    return [c for c in commits if len(c.changes) <= max_changeset_size]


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
