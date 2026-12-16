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


# --- AC3: thresholds and ordering ----------------------------------------


def _commits_for(path: str, *authors: str) -> list[Commit]:
    """One commit per author entry, each touching only path."""
    return [make_commit(author, path) for author in authors]


def _paths(results: list[KnowledgeResult]) -> list[str]:
    return [r.path for r in results]


def test_empty_history_returns_no_results() -> None:
    assert analyze_knowledge([], min_revs=1, min_share=0) == []


def test_single_file_meeting_both_thresholds_is_returned() -> None:
    results = analyze_knowledge(_commits_for("a.py", "Ada"), min_revs=1, min_share=0)
    assert _paths(results) == ["a.py"]


def test_min_revs_boundary_keeps_file_at_limit_and_drops_one_below() -> None:
    commits = _commits_for("three.py", "Ada", "Ada", "Ada") + _commits_for(
        "two.py", "Ada", "Ada"
    )
    assert _paths(analyze_knowledge(commits, min_revs=3, min_share=0)) == ["three.py"]


def test_min_share_boundary_keeps_file_at_limit_and_drops_one_past() -> None:
    # Ada owns 3 of 4 commits -> share 75.
    commits = _commits_for("a.py", "Ada", "Ada", "Ada", "Bob")
    assert _paths(analyze_knowledge(commits, min_revs=1, min_share=75)) == ["a.py"]
    assert analyze_knowledge(commits, min_revs=1, min_share=76) == []


def test_both_thresholds_must_hold() -> None:
    commits = (
        _commits_for("silo.py", "Ada", "Ada", "Ada")  # revs 3, share 100
        + _commits_for("young.py", "Ada", "Ada")  # revs 2: too few revisions
        + _commits_for("shared.py", "Ada", "Ada", "Bob", "Bob")  # share 50
    )
    assert _paths(analyze_knowledge(commits, min_revs=3, min_share=80)) == ["silo.py"]


def test_defaults_are_min_revs_3_and_min_share_80() -> None:
    commits = (
        _commits_for("silo.py", "Ada", "Ada", "Ada")  # revs 3, share 100: kept
        + _commits_for("edge.py", "Ada", "Ada", "Ada", "Ada", "Bob")  # share 80: kept
        + _commits_for("young.py", "Ada", "Ada")  # revs 2: dropped
        + _commits_for("mixed.py", "Ada", "Ada", "Ada", "Bob")  # share 75: dropped
    )
    assert sorted(_paths(analyze_knowledge(commits))) == ["edge.py", "silo.py"]


def test_results_sorted_by_share_desc_then_revs_desc_then_path_asc() -> None:
    # Input order is deliberately the reverse of the expected order.
    commits = (
        _commits_for("c.py", "Ada", "Ada", "Ada", "Bob")  # share 75, revs 4
        + _commits_for("b.py", "Ada", "Ada", "Ada")  # share 100, revs 3
        + _commits_for("z.py", "Ada", "Ada", "Ada", "Ada")  # share 100, revs 4
        + _commits_for("a.py", "Ada", "Ada", "Ada")  # share 100, revs 3
    )
    results = analyze_knowledge(commits, min_revs=1, min_share=0)
    assert _paths(results) == ["z.py", "a.py", "b.py", "c.py"]


# --- AC4: exclusions -----------------------------------------------------


def _analyze_excluding(commits: list[Commit], *patterns: str) -> list[str]:
    return sorted(
        _paths(analyze_knowledge(commits, min_revs=1, min_share=0, exclude=patterns))
    )


MIXED_PATHS = [
    make_commit("Ada", "src/app.py", "poetry.lock", "docs/guide.md"),
    make_commit("Bob", "src/app.py", "README.md"),
]


def test_files_matching_an_exclude_glob_are_ignored() -> None:
    assert _analyze_excluding(MIXED_PATHS, "*.lock") == [
        "README.md",
        "docs/guide.md",
        "src/app.py",
    ]


def test_a_file_matching_any_of_several_globs_is_ignored() -> None:
    assert _analyze_excluding(MIXED_PATHS, "*.lock", "docs/*") == [
        "README.md",
        "src/app.py",
    ]


def test_no_exclude_globs_keeps_every_file() -> None:
    assert _analyze_excluding(MIXED_PATHS) == [
        "README.md",
        "docs/guide.md",
        "poetry.lock",
        "src/app.py",
    ]


def test_a_glob_matching_nothing_changes_nothing() -> None:
    assert _analyze_excluding(MIXED_PATHS, "*.go") == _analyze_excluding(MIXED_PATHS)


def test_excluding_one_file_leaves_other_files_statistics_unchanged() -> None:
    results = analyze_knowledge(
        MIXED_PATHS, min_revs=1, min_share=0, exclude=["*.lock", "docs/*"]
    )
    app = next(r for r in results if r.path == "src/app.py")
    assert (app.revs, app.authors, app.share) == (2, 2, 50)


def test_history_of_only_excluded_files_returns_no_results() -> None:
    commits = [make_commit("Ada", "a.lock"), make_commit("Ada", "b.lock")]
    assert _analyze_excluding(commits, "*.lock") == []
