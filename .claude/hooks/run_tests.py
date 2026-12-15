"""Stop hook (#80): run the tests for what changed before Claude may finish.

Looks at uncommitted changes (`git status --porcelain`):
- anything under `web/` -> `npm test` in web/ (Vitest + coverage gate)
- any `.py` file        -> `pytest -q`
On failure, exit 2: Claude is blocked from stopping and sees the output.
`stop_hook_active` is honoured so a still-failing suite cannot loop forever.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

from hooklib import block, project_dir, read_event

TAIL_LINES = 40


def changed_paths(root: Path) -> list[str]:
    out = subprocess.run(
        ["git", "status", "--porcelain"], cwd=root, capture_output=True, text=True
    ).stdout
    return [line[3:].split(" -> ")[-1].strip('"') for line in out.splitlines() if line]


def suites_for(paths: list[str], root: Path) -> list[tuple[str, list[str], Path]]:
    suites = []
    if (
        any(p.startswith("web/") for p in paths)
        and (root / "web/node_modules").is_dir()
    ):
        suites.append(
            ("web tests (npm test)", ["npm", "test", "--silent"], root / "web")
        )
    if any(p.endswith(".py") for p in paths):
        venv = root / ".venv/bin/pytest"
        pytest = str(venv) if venv.exists() else shutil.which("pytest")
        if pytest:
            suites.append(("python tests (pytest -q)", [pytest, "-q"], root))
    return suites


def tail(text: str) -> str:
    return "\n".join(text.strip().splitlines()[-TAIL_LINES:])


def main() -> None:
    event = read_event()
    if event.get("stop_hook_active"):
        return
    root = project_dir()
    failures = []
    for name, cmd, cwd in suites_for(changed_paths(root), root):
        result = subprocess.run(
            cmd, cwd=cwd, capture_output=True, text=True, timeout=600
        )
        if result.returncode != 0:
            failures.append(f"## {name} failed\n{tail(result.stdout + result.stderr)}")
    if failures:
        block(
            "Tests are failing; fix them before finishing.\n\n" + "\n\n".join(failures)
        )


if __name__ == "__main__":
    main()
