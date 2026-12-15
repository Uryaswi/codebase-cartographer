"""Shared helpers for Claude Code hooks (stdlib only)."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path


def read_event() -> dict:
    """Parse the hook event JSON that Claude Code sends on stdin."""
    raw = sys.stdin.read()
    return json.loads(raw) if raw.strip() else {}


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


def block(reason: str) -> None:
    """Exit 2: Claude Code blocks the action and shows `reason` to Claude."""
    print(reason, file=sys.stderr)
    sys.exit(2)
