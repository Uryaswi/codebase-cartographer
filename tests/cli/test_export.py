import json
from pathlib import Path

import pytest

from cartographer.cli import main
from tests.cli.gitrepo import commit_files, git


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    git(tmp_path, "init", "-q")
    commit_files(tmp_path, "Ada", "2026-01-01", {"a.py": "1\n2\n", "gone.py": "x\n"})
    commit_files(tmp_path, "Bob", "2026-01-02", {"a.py": "1\n2\n3\n"})
    return tmp_path


def run_export(repo: Path, capsys: pytest.CaptureFixture[str], *extra: str) -> dict:
    assert main(["export", "--repo", str(repo), *extra]) == 0
    return json.loads(capsys.readouterr().out)


def test_export_prints_one_carto_export_document(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    doc = run_export(repo, capsys)
    assert doc["schema"] == "carto-export/1"
    assert len(doc["generated_at"]) == 10  # ISO YYYY-MM-DD
    assert [c["author"] for c in doc["commits"]] == ["Bob", "Ada"]
    assert doc["commits"][0]["date"] == "2026-01-02"
    assert doc["commits"][0]["changes"] == [{"path": "a.py", "added": 1, "deleted": 0}]
    assert doc["sizes"]["a.py"] == 3


def test_sizes_only_include_files_in_the_working_tree(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    (repo / "gone.py").unlink()
    commit_files(repo, "Ada", "2026-01-03", {})
    doc = run_export(repo, capsys)
    assert "gone.py" not in doc["sizes"]
    assert any(c["path"] == "gone.py" for x in doc["commits"] for c in x["changes"])


def test_exclude_option_removes_matching_files(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    doc = run_export(repo, capsys, "--exclude", "gone.*")
    paths = {c["path"] for x in doc["commits"] for c in x["changes"]}
    assert paths == {"a.py"}
    assert set(doc["sizes"]) == {"a.py"}


def test_anonymize_option_hides_author_names(
    repo: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    doc = run_export(repo, capsys, "--anonymize")
    assert [c["author"] for c in doc["commits"]] == ["author-2", "author-1"]
