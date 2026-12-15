"""PostToolUse hook (#79): auto-format and lint the file Claude just edited.

- `.py`: `ruff check --fix` then `ruff format`.
- `web/**/*.{ts,tsx,js,mjs,jsx}`: Prettier then `eslint --fix`.
- `web/**/*.{css,json,md}`: Prettier only.
Problems that cannot be auto-fixed, and tools that time out, exit 2 so Claude
sees them. Missing tools (no `.venv`, no `web/node_modules`) are skipped.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path, PurePosixPath

from hooklib import BadEvent, block, project_dir, read_event, relative_path, run, skip
from hooklib import tool as find_tool

WEB_LINT = {".ts", ".tsx", ".js", ".jsx", ".mjs"}
WEB_FORMAT_ONLY = {".css", ".json", ".md"}
STEP_TIMEOUT = 50  # two steps per file stay under the 120 s hook timeout


def check_python(rel: str, root: Path) -> str | None:
    ruff = find_tool(root, "ruff")
    if ruff is None:
        skip("ruff not found (create .venv: pip install -e '.[dev]')")
    result = run([ruff, "check", "--fix", rel], root, STEP_TIMEOUT)
    run([ruff, "format", rel], root, STEP_TIMEOUT)
    return None if result.returncode == 0 else result.stdout + result.stderr


def check_web(rel: str, root: Path, lint: bool) -> str | None:
    web = root / "web"
    if not (web / "node_modules").is_dir() or shutil.which("npx") is None:
        skip("web/node_modules or npx missing (run npm ci in web/)")
    target = PurePosixPath(rel).relative_to("web").as_posix()
    run(
        ["npx", "--no-install", "prettier", "--write", "--ignore-unknown", target],
        web,
        STEP_TIMEOUT,
    )
    if not lint:
        return None
    result = run(["npx", "--no-install", "eslint", "--fix", target], web, STEP_TIMEOUT)
    return None if result.returncode == 0 else result.stdout + result.stderr


def problems_for(rel: str, root: Path) -> str | None:
    suffix = PurePosixPath(rel).suffix
    if suffix == ".py":
        return check_python(rel, root)
    if rel.startswith("web/") and suffix in WEB_LINT | WEB_FORMAT_ONLY:
        return check_web(rel, root, lint=suffix in WEB_LINT)
    return None


def main() -> None:
    try:
        event = read_event()
    except BadEvent as exc:
        skip(str(exc))
    file_path = (event.get("tool_input") or {}).get("file_path")
    if not file_path:
        return
    root = project_dir()
    rel = relative_path(file_path, root)
    if rel.startswith("/") or not (root / rel).is_file():
        return
    try:
        problems = problems_for(rel, root)
    except subprocess.TimeoutExpired as exc:
        block(
            f"Formatter/linter timed out on {rel} after {exc.timeout}s; run it by hand."
        )
    if problems:
        block(
            f"Lint problems in {rel} that could not be auto-fixed:\n{problems.strip()}"
        )


if __name__ == "__main__":
    main()
