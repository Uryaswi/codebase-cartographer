from datetime import date

from cartographer.analysis.knowledge import analyze_knowledge
from cartographer.models import Commit, FileChange, KnowledgeResult


def make_commit(author: str, *paths: str) -> Commit:
    return Commit(
        hash="abc1234",
        date=date(2026, 1, 1),
        author=author,
        changes=tuple(FileChange(path, 1, 0) for path in paths),
    )


def _by_path(commits: list[Commit]) -> dict[str, KnowledgeResult]:
    results = analyze_knowledge(commits, min_revs=1, min_share=0)
    return {r.path: r for r in results}


# a.py: Ada x3, Bob x1 -> 4 revs, 2 authors, Ada owns 75%.
ADA_OWNS_A = [
    make_commit("Ada", "a.py"),
    make_commit("Ada", "a.py", "b.py"),
    make_commit("Ada", "a.py"),
    make_commit("Bob", "a.py", "b.py"),
]


def test_result_reports_all_author_statistics() -> None:
    assert _by_path(ADA_OWNS_A)["a.py"] == KnowledgeResult(
        path="a.py", revs=4, authors=2, top_author="Ada", top_commits=3, share=75
    )


def test_share_is_integer_percent_rounded_down() -> None:
    commits = [
        make_commit("Ada", "c.py"),
        make_commit("Ada", "c.py"),
        make_commit("Bob", "c.py"),
    ]
    assert _by_path(commits)["c.py"].share == 66


def test_every_touched_file_gets_a_result() -> None:
    assert sorted(_by_path(ADA_OWNS_A)) == ["a.py", "b.py"]


def test_single_author_file_has_full_share() -> None:
    commits = [make_commit("Ada", "solo.py"), make_commit("Ada", "solo.py")]
    result = _by_path(commits)["solo.py"]
    assert (result.authors, result.top_commits, result.share) == (1, 2, 100)


def test_file_listed_twice_in_one_commit_counts_once() -> None:
    commits = [make_commit("Ada", "a.py", "a.py"), make_commit("Bob", "a.py")]
    result = _by_path(commits)["a.py"]
    assert (result.revs, result.top_commits, result.share) == (2, 1, 50)


# --- AC2: top-author tie-break -------------------------------------------


def test_tied_top_authors_pick_alphabetically_smallest_name() -> None:
    commits = [
        make_commit("Zed", "t.py"),
        make_commit("Zed", "t.py"),
        make_commit("Ada", "t.py"),
        make_commit("Ada", "t.py"),
    ]
    result = _by_path(commits)["t.py"]
    assert (result.top_author, result.top_commits, result.share) == ("Ada", 2, 50)


def test_three_way_tie_picks_alphabetically_smallest_name() -> None:
    commits = [
        make_commit("Mia", "t.py"),
        make_commit("Zed", "t.py"),
        make_commit("Bob", "t.py"),
    ]
    assert _by_path(commits)["t.py"].top_author == "Bob"


def test_tie_below_the_top_count_does_not_change_top_author() -> None:
    commits = [
        make_commit("Zed", "t.py"),
        make_commit("Zed", "t.py"),
        make_commit("Bob", "t.py"),
        make_commit("Ada", "t.py"),
    ]
    assert _by_path(commits)["t.py"].top_author == "Zed"
