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


def _authors(doc: dict) -> list[str]:
    return [c["author"] for c in doc["commits"]]


def test_anonymize_numbers_authors_by_first_appearance_oldest_first() -> None:
    commits = [  # newest first, as git log prints them
        make_commit("c3", 3, "Ada", "a.py"),
        make_commit("c2", 2, "Bob", "a.py"),
        make_commit("c1", 1, "Cy", "a.py"),
        make_commit("c0", 1, "Bob", "a.py"),
    ]
    doc = build_export(commits, {}, generated_at="x", anonymize=True)
    assert _authors(doc) == ["author-3", "author-1", "author-2", "author-1"]


def test_anonymize_off_keeps_names() -> None:
    doc = build_export(COMMITS, {}, generated_at="x", anonymize=False)
    assert _authors(doc) == ["Bob", "Ada"]


def test_anonymized_document_contains_no_real_name() -> None:
    doc = build_export(COMMITS, {}, generated_at="x", anonymize=True)
    assert "Ada" not in str(doc) and "Bob" not in str(doc)
