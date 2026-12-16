import json
from pathlib import Path

import pytest

from cartographer.cli import main
from tests.cli.gitrepo import commit_files, git


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    """silo.py:       Ada x3                -> revs 3, share 100
    vendor/lib.js: Ada x3                -> revs 3, share 100
    core/db.py:    Ada x4, Bob x1        -> revs 5, share 80
    shared.py:     Ada x2, Bob x2        -> revs 4, share 50
    """
    git(tmp_path, "init", "-q")
    history = [
        ("Ada", ["silo.py", "vendor/lib.js", "core/db.py", "shared.py"]),
        ("Ada", ["silo.py", "vendor/lib.js", "core/db.py", "shared.py"]),
        ("Ada", ["silo.py", "vendor/lib.js", "core/db.py"]),
        ("Ada", ["core/db.py"]),
        ("Bob", ["core/db.py", "shared.py"]),
        ("Bob", ["shared.py"]),
    ]
    for day, (author, paths) in enumerate(history, start=1):
        files = {path: f"{day}\n" for path in paths}
        commit_files(tmp_path, author, f"2026-01-{day:02d}", files)
    return tmp_path


def _run(capsys: pytest.CaptureFixture[str], repo: Path, *args: str) -> str:
    assert main(["knowledge", "--repo", str(repo), *args]) == 0
    return capsys.readouterr().out


def test_table_lists_silos_with_default_thresholds(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    lines = _run(capsys, repo).splitlines()
    assert lines[0].split() == ["PATH", "REVS", "AUTHORS", "TOP", "AUTHOR", "SHARE"]
    assert [line.split() for line in lines[1:]] == [
        ["silo.py", "3", "1", "Ada", "100%"],
        ["vendor/lib.js", "3", "1", "Ada", "100%"],
        ["core/db.py", "5", "2", "Ada", "80%"],
    ]


def test_json_output(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    data = json.loads(_run(capsys, repo, "--json", "--min-share", "50"))
    assert data[-1] == {
        "path": "shared.py",
        "revs": 4,
        "authors": 2,
        "top_author": "Ada",
        "top_commits": 2,
        "share": 50,
    }
    assert [d["path"] for d in data] == [
        "silo.py",
        "vendor/lib.js",
        "core/db.py",
        "shared.py",
    ]


def test_min_revs_and_excludes(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    data = json.loads(_run(capsys, repo, "--json", "--exclude", "vendor/*"))
    assert [d["path"] for d in data] == ["silo.py", "core/db.py"]
    data = json.loads(_run(capsys, repo, "--json", "--min-revs", "4"))
    assert [d["path"] for d in data] == ["core/db.py"]


def test_no_results_message(repo: Path, capsys: pytest.CaptureFixture[str]) -> None:
    assert _run(capsys, repo, "--min-revs", "6") == "No knowledge silos found.\n"


@pytest.mark.parametrize(
    "args", [["--min-share", "101"], ["--min-share", "-1"], ["--min-revs", "0"]]
)
def test_rejects_out_of_range_thresholds(repo: Path, args: list[str]) -> None:
    with pytest.raises(SystemExit):
        main(["knowledge", "--repo", str(repo), *args])
