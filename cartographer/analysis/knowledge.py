"""Knowledge risk / bus factor analysis (PRD F4). Pure: list[Commit] in, results out."""

from collections import Counter, defaultdict

from cartographer.models import Commit, KnowledgeResult


def analyze_knowledge(
    commits: list[Commit], *, min_revs: int = 3, min_share: int = 80
) -> list[KnowledgeResult]:
    return [
        _to_result(path, counts)
        for path, counts in _commits_per_author(commits).items()
    ]


def _commits_per_author(commits: list[Commit]) -> dict[str, Counter[str]]:
    """For each file, how many commits each author made to it (once per commit)."""
    by_file: dict[str, Counter[str]] = defaultdict(Counter)
    for commit in commits:
        for path in {change.path for change in commit.changes}:
            by_file[path][commit.author] += 1
    return by_file


def _to_result(path: str, counts: Counter[str]) -> KnowledgeResult:
    revs = counts.total()
    top_author, top_commits = min(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return KnowledgeResult(
        path=path,
        revs=revs,
        authors=len(counts),
        top_author=top_author,
        top_commits=top_commits,
        share=(100 * top_commits) // revs,
    )
