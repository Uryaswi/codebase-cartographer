from datetime import date

from cartographer.analysis.export import build_export
from cartographer.models import Commit, FileChange


def make_commit(hash_: str, day: int, author: str, *paths: str) -> Commit:
    return Commit(
        hash=hash_,
        date=date(2026, 1, day),
        author=author,
        changes=tuple(FileChange(path, 2, 1) for path in paths),
    )


# git log order: newest first.
COMMITS = [
    make_commit("bbb2222", 2, "Bob", "web/app.ts", "a.py"),
    make_commit("aaa1111", 1, "Ada", "a.py"),
]


def test_document_has_schema_date_commits_and_sizes() -> None:
    doc = build_export(COMMITS, {"a.py": 10}, generated_at="2026-12-15")
    assert doc == {
        "schema": "carto-export/1",
        "generated_at": "2026-12-15",
        "commits": [
            {
                "hash": "bbb2222",
                "date": "2026-01-02",
                "author": "Bob",
                "changes": [
                    {"path": "web/app.ts", "added": 2, "deleted": 1},
                    {"path": "a.py", "added": 2, "deleted": 1},
                ],
            },
            {
                "hash": "aaa1111",
                "date": "2026-01-01",
                "author": "Ada",
                "changes": [{"path": "a.py", "added": 2, "deleted": 1}],
            },
        ],
        "sizes": {"a.py": 10},
    }


def test_empty_history_exports_empty_lists() -> None:
    doc = build_export([], {}, generated_at="2026-12-15")
    assert doc["commits"] == [] and doc["sizes"] == {}
    assert doc["schema"] == "carto-export/1"


def _paths(doc: dict) -> set[str]:
    return {c["path"] for commit in doc["commits"] for c in commit["changes"]}


def test_excluded_files_are_absent_from_commits_and_sizes() -> None:
    sizes = {"a.py": 10, "web/app.ts": 5}
    doc = build_export(COMMITS, sizes, generated_at="x", exclude=["web/*"])
    assert _paths(doc) == {"a.py"}
    assert doc["sizes"] == {"a.py": 10}


def test_commit_touching_only_excluded_files_keeps_its_hash() -> None:
    doc = build_export(COMMITS, {}, generated_at="x", exclude=["*.py"])
    assert [c["hash"] for c in doc["commits"]] == ["bbb2222", "aaa1111"]
    assert doc["commits"][1]["changes"] == []


def test_any_matching_glob_excludes() -> None:
    doc = build_export(COMMITS, {}, generated_at="x", exclude=["*.md", "a.py"])
    assert _paths(doc) == {"web/app.ts"}
