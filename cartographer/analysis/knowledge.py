"""Knowledge risk / bus factor analysis (PRD F4). Pure: list[Commit] in, results out."""

from collections import Counter, defaultdict

from cartographer.models import Commit, KnowledgeResult


def analyze_knowledge(
    commits: list[Commit], *, min_revs: int = 3, min_share: int = 80
) -> list[KnowledgeResult]:
    by_file: dict[str, Counter[str]] = defaultdict(Counter)
    for commit in commits:
        for path in {change.path for change in commit.changes}:
            by_file[path][commit.author] += 1
    results = []
    for path, counts in by_file.items():
        revs = sum(counts.values())
        top_author, top_commits = counts.most_common(1)[0]
        results.append(
            KnowledgeResult(
                path=path,
                revs=revs,
                authors=len(counts),
                top_author=top_author,
                top_commits=top_commits,
                share=(100 * top_commits) // revs,
            )
        )
    return results
