from datetime import date

from cartographer.analysis.coupling import analyze_coupling
from cartographer.models import Commit, FileChange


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
