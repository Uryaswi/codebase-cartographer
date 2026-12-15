"""Shared helpers for Claude Code hooks (stdlib only)."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path


class BadEvent(ValueError):
    """The hook received stdin that is not a JSON object."""


def read_event() -> dict:
    """Parse the hook event JSON that Claude Code sends on stdin."""
    raw = sys.stdin.read()
    if not raw.strip():
        return {}
    try:
        event = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise BadEvent(f"hook input is not JSON: {exc}") from exc
    if not isinstance(event, dict):
        raise BadEvent("hook input is not a JSON object")
    return event


def project_dir() -> Path:
    """Repository root: CLAUDE_PROJECT_DIR when set, else the current directory."""
    return Path(os.environ.get("CLAUDE_PROJECT_DIR", os.getcwd())).resolve()


def relative_path(file_path: str, root: Path) -> str:
    """Path relative to the repo root with forward slashes; absolute if outside it."""
    path = Path(file_path)
    if not path.is_absolute():
        path = root / path
    path = path.resolve()
    try:
        return path.relative_to(root).as_posix()
    except ValueError:
        return path.as_posix()


def tool(root: Path, name: str) -> str | None:
    """`.venv/bin/<name>` when present, else <name> on PATH, else None."""
    venv = root / ".venv" / "bin" / name
    return str(venv) if venv.exists() else shutil.which(name)


def run(cmd: list[str], cwd: Path, timeout: int) -> subprocess.CompletedProcess[str]:
    """Run without a shell; raises subprocess.TimeoutExpired past `timeout` s."""
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)


def skip(reason: str) -> None:
    """Exit 0 with a notice: the check could not run, so it does not block."""
    print(f"hook skipped: {reason}", file=sys.stderr)
    sys.exit(0)


def block(reason: str) -> None:
    """Exit 2: Claude Code blocks the action and shows `reason` to Claude."""
    print(reason, file=sys.stderr)
    sys.exit(2)
