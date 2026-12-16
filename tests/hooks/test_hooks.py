"""Tests for the Claude Code hooks in .claude/hooks (#79, #80).

The hooks are run as Claude Code runs them: a subprocess fed the event JSON
on stdin. Exit 2 means "blocked", with the reason on stderr.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

HOOKS = Path(__file__).resolve().parents[2] / ".claude" / "hooks"


def run_hook(name: str, event: dict, root: Path) -> subprocess.CompletedProcess[str]:
    env = {**os.environ, "CLAUDE_PROJECT_DIR": str(root)}
    return subprocess.run(
        [sys.executable, str(HOOKS / name)],
        input=json.dumps(event),
        capture_output=True,
        text=True,
        env=env,
        timeout=60,
    )


def tool_event(tool: str, path: str) -> dict:
    return {"tool_name": tool, "tool_input": {"file_path": path}}


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    migration = tmp_path / "web/prisma/migrations/20260101000000_init/migration.sql"
    migration.parent.mkdir(parents=True)
    migration.write_text("CREATE TABLE x ();\n")
    return tmp_path


@pytest.mark.parametrize("tool", ["Read", "Edit", "Write"])
@pytest.mark.parametrize("path", [".env", "web/.env", "web/.env.local"])
def test_env_files_are_blocked_for_every_tool(repo: Path, tool: str, path: str) -> None:
    result = run_hook("protect_files.py", tool_event(tool, path), repo)
    assert result.returncode == 2
    assert "secrets" in result.stderr


def test_env_example_is_allowed(repo: Path) -> None:
    result = run_hook("protect_files.py", tool_event("Edit", "web/.env.example"), repo)
    assert result.returncode == 0


def test_absolute_paths_inside_the_repo_are_checked(repo: Path) -> None:
    event = tool_event("Write", str(repo / ".env"))
    assert run_hook("protect_files.py", event, repo).returncode == 2


def test_existing_migration_cannot_be_edited(repo: Path) -> None:
    path = "web/prisma/migrations/20260101000000_init/migration.sql"
    result = run_hook("protect_files.py", tool_event("Edit", path), repo)
    assert result.returncode == 2
    assert "new one" in result.stderr


def test_existing_migration_can_be_read(repo: Path) -> None:
    path = "web/prisma/migrations/20260101000000_init/migration.sql"
    assert run_hook("protect_files.py", tool_event("Read", path), repo).returncode == 0


def test_new_migration_can_be_written(repo: Path) -> None:
    path = "web/prisma/migrations/20260202000000_next/migration.sql"
    assert run_hook("protect_files.py", tool_event("Write", path), repo).returncode == 0


@pytest.mark.parametrize("path", ["web/package-lock.json", "uv.lock"])
def test_lockfiles_cannot_be_written(repo: Path, path: str) -> None:
    result = run_hook("protect_files.py", tool_event("Write", path), repo)
    assert result.returncode == 2
    assert "lockfile" in result.stderr


@pytest.mark.parametrize("path", ["web/src/app/page.tsx", "cartographer/cli.py"])
def test_ordinary_source_files_are_allowed(repo: Path, path: str) -> None:
    assert run_hook("protect_files.py", tool_event("Edit", path), repo).returncode == 0


def test_event_without_a_file_path_is_allowed(repo: Path) -> None:
    event = {"tool_name": "Bash", "tool_input": {"command": "ls"}}
    assert run_hook("protect_files.py", event, repo).returncode == 0


def test_stop_hook_does_nothing_when_already_active(repo: Path) -> None:
    result = run_hook("run_tests.py", {"stop_hook_active": True}, repo)
    assert result.returncode == 0


def test_stop_hook_passes_when_nothing_changed(tmp_path: Path) -> None:
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    assert run_hook("run_tests.py", {}, tmp_path).returncode == 0


def test_format_hook_ignores_files_outside_the_repo(
    repo: Path, tmp_path_factory
) -> None:
    outside = tmp_path_factory.mktemp("elsewhere") / "x.py"
    outside.write_text("x=1\n")
    result = run_hook("format_lint.py", tool_event("Write", str(outside)), repo)
    assert result.returncode == 0
    assert outside.read_text() == "x=1\n"


# --- Review follow-ups (PR #2 C.L.E.A.R. + security review) ---


@pytest.mark.parametrize("path", ["web/.ENV", "web/.Env.Local"])
def test_env_match_ignores_letter_case(repo: Path, path: str) -> None:
    assert run_hook("protect_files.py", tool_event("Read", path), repo).returncode == 2


@pytest.mark.parametrize(
    "tool_input", [{"pattern": "KEY", "path": "web/.env.local"}, {"glob": "**/.env*"}]
)
def test_grep_on_env_files_is_blocked(repo: Path, tool_input: dict) -> None:
    event = {"tool_name": "Grep", "tool_input": tool_input}
    assert run_hook("protect_files.py", event, repo).returncode == 2


def test_grep_on_source_is_allowed(repo: Path) -> None:
    event = {"tool_name": "Grep", "tool_input": {"pattern": "x", "path": "web/src"}}
    assert run_hook("protect_files.py", event, repo).returncode == 0


def test_malformed_input_fails_closed(repo: Path) -> None:
    env = {**os.environ, "CLAUDE_PROJECT_DIR": str(repo)}
    result = subprocess.run(
        [sys.executable, str(HOOKS / "protect_files.py")],
        input="{not json",
        capture_output=True,
        text=True,
        env=env,
    )
    assert result.returncode == 2
    assert "fails closed" in result.stderr


def _git_repo(path: Path) -> Path:
    subprocess.run(["git", "init", "-q"], cwd=path, check=True)
    # Point the temp repo's .venv at the interpreter running the tests, so ruff and
    # pytest are found from any checkout (git worktrees have no .venv of their own).
    (path / ".venv").symlink_to(Path(sys.executable).parent.parent)
    return path


def test_stop_hook_blocks_on_failing_test_in_new_untracked_folder(
    tmp_path: Path,
) -> None:
    repo = _git_repo(tmp_path)
    (repo / "pkg").mkdir()
    (repo / "pkg/test_new.py").write_text("def test_x():\n    assert 1 == 2\n")
    result = run_hook("run_tests.py", {}, repo)
    assert result.returncode == 2
    assert "python tests (pytest -q) failed" in result.stderr


def test_stop_hook_skips_outside_a_git_repo(tmp_path: Path) -> None:
    result = run_hook("run_tests.py", {}, tmp_path)
    assert result.returncode == 0
    assert "skipped" in result.stderr


def test_format_hook_fixes_python_and_passes(tmp_path: Path) -> None:
    repo = _git_repo(tmp_path)
    source = repo / "mod.py"
    source.write_text("import os\nx   =  1\n")
    result = run_hook("format_lint.py", tool_event("Write", "mod.py"), repo)
    assert result.returncode == 0
    assert source.read_text() == "x = 1\n"


def test_format_hook_reports_unfixable_python_problem(tmp_path: Path) -> None:
    repo = _git_repo(tmp_path)
    (repo / "mod.py").write_text("def f():\n    return undefined_name\n")
    result = run_hook("format_lint.py", tool_event("Write", "mod.py"), repo)
    assert result.returncode == 2
    assert "F821" in result.stderr
