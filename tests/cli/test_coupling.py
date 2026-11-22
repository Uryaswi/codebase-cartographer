import json
from pathlib import Path

import pytest

from cartographer.cli import main
from tests.cli.gitrepo import commit_files, git


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    """api/routes.py and db/schema.py change together 3 times (cross-module).
    api/routes.py and api/views.py change together 3 times (same module).
    README.md changes alone.
    """
    git(tmp_path, "init", "-q")
    for day in range(1, 4):
        commit_files(
            tmp_path,
            "Ada",
            f"2026-01-0{day}",
            {"api/routes.py": f"{day}\n", "db/schema.py": f"{day}\n"},
        )
        commit_files(
            tmp_path,
            "Ada",
            f"2026-01-1{day}",
            {"api/routes.py": f"v{day}\n", "api/views.py": f"{day}\n"},
        )
    commit_files(tmp_path, "Ada", "2026-01-20", {"README.md": "hi\n"})
    return tmp_path


def _run(capsys: pytest.CaptureFixture[str], repo: Path, *args: str) -> str:
    assert main(["coupling", "--repo", str(repo), *args]) == 0
    return capsys.readouterr().out


def test_table_marks_cross_module_pairs(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    lines = _run(capsys, repo).splitlines()
    assert lines[0].split() == ["FILE", "A", "FILE", "B", "SHARED", "DEGREE"]
    rows = {tuple(line.split()[:2]): line for line in lines[1:]}
    assert rows[("api/routes.py", "db/schema.py")].endswith("⚠")
    assert not rows[("api/routes.py", "api/views.py")].endswith("⚠")


def test_json_output(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    data = json.loads(_run(capsys, repo, "--json"))
    # Both pairs: shared 3, revs 6 and 3 -> degree 600 // 9 = 66; tie on file_a,
    # so file_b decides the order.
    assert data == [
        {
            "file_a": "api/routes.py",
            "file_b": "api/views.py",
            "shared": 3,
            "revs_a": 6,
            "revs_b": 3,
            "degree": 66,
            "cross_module": False,
        },
        {
            "file_a": "api/routes.py",
            "file_b": "db/schema.py",
            "shared": 3,
            "revs_a": 6,
            "revs_b": 3,
            "degree": 66,
            "cross_module": True,
        },
    ]


def test_thresholds_and_excludes(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    data = json.loads(_run(capsys, repo, "--json", "--exclude", "db/*"))
    assert [(d["file_a"], d["file_b"]) for d in data] == [
        ("api/routes.py", "api/views.py")
    ]
    assert _run(capsys, repo, "--min-shared", "4") == "No coupled files found.\n"


def test_rejects_degree_above_100(repo: Path) -> None:
    with pytest.raises(SystemExit):
        main(["coupling", "--repo", str(repo), "--min-degree", "101"])
