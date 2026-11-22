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
    shared: Counter[tuple[str, str]] = Counter()
    revs: Counter[str] = Counter()
    for commit in commits:
        paths = sorted({change.path for change in commit.changes})
        revs.update(paths)
        shared.update(combinations(paths, 2))
    return [
        CouplingResult(
            a, b, count, revs[a], revs[b], (200 * count) // (revs[a] + revs[b]), False
        )
        for (a, b), count in shared.items()
    ]
