"""PostToolUse hook (#79): auto-format and lint the file Claude just edited.

- `.py`: `ruff check --fix` then `ruff format`.
- `web/**/*.{ts,tsx,js,mjs,jsx}`: Prettier then `eslint --fix`.
- `web/**/*.{css,json,md}`: Prettier only.
Problems that cannot be auto-fixed exit 2 so Claude sees them and fixes them.
"""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path, PurePosixPath

from hooklib import block, project_dir, read_event, relative_path

WEB_LINT = {".ts", ".tsx", ".js", ".jsx", ".mjs"}
WEB_FORMAT_ONLY = {".css", ".json", ".md"}


def run(cmd: list[str], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=120)


def ruff_bin(root: Path) -> str | None:
    venv = root / ".venv" / "bin" / "ruff"
    return str(venv) if venv.exists() else shutil.which("ruff")


def check_python(rel: str, root: Path) -> str | None:
    ruff = ruff_bin(root)
    if ruff is None:
        return None
    result = run([ruff, "check", "--fix", rel], root)
    run([ruff, "format", rel], root)
    return None if result.returncode == 0 else result.stdout + result.stderr


def check_web(rel: str, root: Path, lint: bool) -> str | None:
    web = root / "web"
    if not (web / "node_modules").is_dir():
        return None
    target = PurePosixPath(rel).relative_to("web").as_posix()
    run(["npx", "--no-install", "prettier", "--write", "--ignore-unknown", target], web)
    if not lint:
        return None
    result = run(["npx", "--no-install", "eslint", "--fix", target], web)
    return None if result.returncode == 0 else result.stdout + result.stderr


def problems_for(rel: str, root: Path) -> str | None:
    suffix = PurePosixPath(rel).suffix
    if suffix == ".py":
        return check_python(rel, root)
    if rel.startswith("web/") and suffix in WEB_LINT | WEB_FORMAT_ONLY:
        return check_web(rel, root, lint=suffix in WEB_LINT)
    return None


def main() -> None:
    event = read_event()
    file_path = (event.get("tool_input") or {}).get("file_path")
    if not file_path:
        return
    root = project_dir()
    rel = relative_path(file_path, root)
    if rel.startswith("/") or not (root / rel).is_file():
        return
    problems = problems_for(rel, root)
    if problems:
        block(
            f"Lint problems in {rel} that could not be auto-fixed:\n{problems.strip()}"
        )


if __name__ == "__main__":
    main()
