from datetime import date

from cartographer.analysis.coupling import analyze_coupling
from cartographer.models import Commit, CouplingResult, FileChange


def make_commit(*paths: str) -> Commit:
    return Commit(
        hash="abc1234",
        date=date(2026, 1, 1),
        author="Ada",
        changes=tuple(FileChange(path, 1, 0) for path in paths),
    )


def _pairs(commits: list[Commit]) -> dict[tuple[str, str], int]:
    results = analyze_coupling(commits, min_shared=1, min_degree=0)
    return {(r.file_a, r.file_b): r.shared for r in results}


def test_each_unordered_pair_in_a_commit_is_counted_once() -> None:
    commits = [make_commit("c.py", "a.py", "b.py")]
    assert _pairs(commits) == {
        ("a.py", "b.py"): 1,
        ("a.py", "c.py"): 1,
        ("b.py", "c.py"): 1,
    }


def test_pairs_are_stored_alphabetically_and_accumulate() -> None:
    commits = [make_commit("b.py", "a.py"), make_commit("a.py", "b.py")]
    assert _pairs(commits) == {("a.py", "b.py"): 2}


def test_single_file_commit_produces_no_pairs() -> None:
    assert _pairs([make_commit("a.py")]) == {}


def test_file_is_never_paired_with_itself() -> None:
    assert _pairs([make_commit("a.py", "a.py")]) == {}


def _result(commits: list[Commit], file_a: str, file_b: str) -> CouplingResult:
    results = analyze_coupling(commits, min_shared=1, min_degree=0)
    return next(r for r in results if (r.file_a, r.file_b) == (file_a, file_b))


# a.py and b.py change together twice; a.py also changes alone once.
TWO_SHARED_ONE_SOLO = [
    make_commit("a.py", "b.py"),
    make_commit("a.py", "b.py"),
    make_commit("a.py"),
]


def test_result_reports_shared_and_revisions_of_each_file() -> None:
    commits = TWO_SHARED_ONE_SOLO
    result = _result(commits, "a.py", "b.py")
    assert (result.shared, result.revs_a, result.revs_b) == (2, 3, 2)


def test_degree_is_shared_over_average_revisions_as_integer_percent() -> None:
    commits = TWO_SHARED_ONE_SOLO
    assert _result(commits, "a.py", "b.py").degree == 80  # 200 * 2 // 5


def test_degree_rounds_down() -> None:
    commits = [make_commit("a.py", "b.py"), make_commit("a.py")]
    assert _result(commits, "a.py", "b.py").degree == 66  # 200 * 1 // 3 = 66.67


def _analyze_small(commits: list[Commit]) -> list[CouplingResult]:
    return analyze_coupling(commits, min_shared=1, min_degree=0, max_changeset_size=2)


def test_commits_above_max_changeset_size_produce_no_pairs() -> None:
    assert _analyze_small([make_commit("a.py", "b.py", "c.py")]) == []


def test_commit_at_max_changeset_size_is_counted() -> None:
    results = _analyze_small([make_commit("a.py", "b.py")])
    assert [(r.file_a, r.file_b) for r in results] == [("a.py", "b.py")]


def test_large_commits_do_not_count_toward_revisions() -> None:
    commits = [make_commit("a.py", "b.py"), make_commit("a.py", "b.py", "c.py")]
    [result] = _analyze_small(commits)
    assert (result.shared, result.revs_a, result.revs_b) == (1, 1, 1)
