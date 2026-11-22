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


def test_default_min_shared_drops_pairs_changed_together_fewer_than_3_times() -> None:
    commits = [make_commit("a.py", "b.py")] * 3 + [make_commit("c.py", "d.py")] * 2
    pairs = [(r.file_a, r.file_b) for r in analyze_coupling(commits)]
    assert pairs == [("a.py", "b.py")]


def test_default_min_degree_drops_weakly_coupled_pairs() -> None:
    # shared 3, revs 23 and 3 -> degree 600 // 26 = 23, below the default 30
    commits = [make_commit("a.py", "b.py")] * 3 + [make_commit("a.py")] * 20
    assert analyze_coupling(commits) == []


def test_thresholds_are_inclusive() -> None:
    commits = [make_commit("a.py", "b.py")] * 3 + [make_commit("a.py")] * 20
    [result] = analyze_coupling(commits, min_shared=3, min_degree=23)
    assert (result.shared, result.degree) == (3, 23)


def test_results_sorted_by_degree_shared_then_file_names() -> None:
    commits = [
        make_commit("x.py", "y.py"),  # degree 100, shared 1
        make_commit("m.py", "o.py"),  # m: 2 revs -> degree 66, shared 1
        make_commit("m.py", "n.py"),  # degree 66, shared 1
        make_commit("e.py", "f.py"),
        make_commit("e.py"),  # e-f: degree 66, shared 1
        make_commit("c.py", "d.py"),
        make_commit("c.py", "d.py"),  # degree 100, shared 2
    ]
    results = analyze_coupling(commits, min_shared=1, min_degree=0)
    assert [(r.file_a, r.file_b, r.degree, r.shared) for r in results] == [
        ("c.py", "d.py", 100, 2),
        ("x.py", "y.py", 100, 1),
        ("e.py", "f.py", 66, 1),
        ("m.py", "n.py", 66, 1),
        ("m.py", "o.py", 66, 1),
    ]


def _analyze_excluding(commits: list[Commit], *globs: str) -> list[CouplingResult]:
    return analyze_coupling(commits, min_shared=1, min_degree=0, exclude=globs)


def test_excluded_files_are_never_paired() -> None:
    commits = [make_commit("a.py", "uv.lock", "docs/guide.md")]
    assert _analyze_excluding(commits, "*.lock", "docs/*") == []


def test_exclusions_apply_before_the_changeset_size_check() -> None:
    commits = [make_commit("a.py", "b.py", "uv.lock")]
    results = analyze_coupling(
        commits, min_shared=1, min_degree=0, max_changeset_size=2, exclude=["*.lock"]
    )
    assert [(r.file_a, r.file_b) for r in results] == [("a.py", "b.py")]


def _cross_module(file_a: str, file_b: str) -> bool:
    [result] = analyze_coupling(
        [make_commit(file_a, file_b)], min_shared=1, min_degree=0
    )
    return result.cross_module


def test_files_in_different_top_level_directories_are_cross_module() -> None:
    assert _cross_module("api/routes.py", "db/schema.py") is True


def test_files_in_the_same_top_level_directory_are_not_cross_module() -> None:
    assert _cross_module("api/routes.py", "api/v2/handlers.py") is False


def test_root_files_belong_to_the_dot_module() -> None:
    assert _cross_module("README.md", "setup.py") is False
    assert _cross_module("README.md", "api/routes.py") is True
