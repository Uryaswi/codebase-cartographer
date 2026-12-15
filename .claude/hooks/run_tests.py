"""Stop hook (#80): run the tests for what changed before Claude may finish.

Looks at uncommitted changes, including every file in new untracked folders:
- anything under `web/` -> `npm test` in web/ (Vitest + coverage gate)
- any `.py` file        -> `pytest -q`
Failing or timed-out suites exit 2: Claude is blocked from stopping and sees
the output. `stop_hook_active` is honoured so a failing suite cannot loop.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

from hooklib import BadEvent, block, project_dir, read_event, run, skip
from hooklib import tool as find_tool

TAIL_LINES = 40
SUITE_TIMEOUT = 280  # two suites stay under the 600 s hook timeout


def changed_paths(root: Path) -> list[str]:
    """Paths from `git status`, NUL-separated so names with spaces survive."""
    if shutil.which("git") is None:
        skip("git not found")
    cmd = ["git", "status", "--porcelain", "-z", "--untracked-files=all"]
    result = run(cmd, root, 30)
    if result.returncode != 0:
        skip(f"git status failed: {result.stderr.strip()}")
    entries = result.stdout.split("\0")
    paths, i = [], 0
    while i < len(entries):
        entry = entries[i]
        if len(entry) > 3:
            paths.append(entry[3:])
            i += 1 if entry[0] not in "RC" else 2  # renames carry the old path next
        else:
            i += 1
    return paths


def suites_for(paths: list[str], root: Path) -> list[tuple[str, list[str], Path]]:
    suites = []
    web_changed = any(p.startswith("web/") for p in paths)
    if web_changed and (root / "web/node_modules").is_dir() and shutil.which("npm"):
        suites.append(
            ("web tests (npm test)", ["npm", "test", "--silent"], root / "web")
        )
    pytest = find_tool(root, "pytest")
    if any(p.endswith(".py") for p in paths) and pytest:
        suites.append(("python tests (pytest -q)", [pytest, "-q"], root))
    return suites


def tail(text: str) -> str:
    return "\n".join(text.strip().splitlines()[-TAIL_LINES:])


def failure_of(name: str, cmd: list[str], cwd: Path) -> str | None:
    try:
        result = run(cmd, cwd, SUITE_TIMEOUT)
    except subprocess.TimeoutExpired:
        return f"## {name} timed out after {SUITE_TIMEOUT}s"
    if result.returncode == 0:
        return None
    return f"## {name} failed\n{tail(result.stdout + result.stderr)}"


def main() -> None:
    try:
        event = read_event()
    except BadEvent as exc:
        skip(str(exc))
    if event.get("stop_hook_active"):
        return
    root = project_dir()
    suites = suites_for(changed_paths(root), root)
    failures = [f for f in (failure_of(*s) for s in suites) if f]
    if failures:
        block(
            "Tests are failing; fix them before finishing.\n\n" + "\n\n".join(failures)
        )


if __name__ == "__main__":
    main()
