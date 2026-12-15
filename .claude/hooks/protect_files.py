"""PreToolUse hook (#80): refuse access to protected files. Fails closed.

Blocks with exit 2 and a reason on stderr:
- Read/Edit/Write/Grep of `.env` and `.env.*` at any depth, any letter case
  (except `.env.example`): secrets.
- Edit/Write of an EXISTING migration under `prisma/migrations/`: applied
  migrations are immutable; schema changes need a new migration.
- Edit/Write of lockfiles: change dependencies with the package manager instead.
Malformed hook input also blocks, so a broken event never lets an action through.
"""

from __future__ import annotations

from fnmatch import fnmatch
from pathlib import Path, PurePosixPath

from hooklib import BadEvent, block, project_dir, read_event, relative_path

WRITE_TOOLS = {"Edit", "Write", "MultiEdit", "NotebookEdit"}
LOCKFILES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "uv.lock",
}


def is_env_file(rel: str) -> bool:
    name = PurePosixPath(rel).name.lower()
    return (name == ".env" or name.startswith(".env.")) and name != ".env.example"


def is_existing_migration(rel: str, root: Path) -> bool:
    parts = PurePosixPath(rel).parts
    in_migrations = "prisma" in parts and "migrations" in parts
    return in_migrations and (root / rel).is_file()


def reason_to_block(tool: str, rel: str, root: Path) -> str | None:
    """Return why `tool` may not touch `rel`, or None when it is allowed."""
    if is_env_file(rel):
        return f"Blocked: {rel} may hold secrets. Use .env.example for documentation."
    if tool not in WRITE_TOOLS:
        return None
    if is_existing_migration(rel, root):
        return (
            f"Blocked: {rel} is an applied migration and must not change. "
            "Edit prisma/schema.prisma and run `npm run db:migrate` "
            "to create a new one."
        )
    if PurePosixPath(rel).name in LOCKFILES:
        return (
            f"Blocked: {rel} is a lockfile. "
            "Change dependencies with the package manager."
        )
    return None


def targets(tool_input: dict) -> list[str]:
    """Paths a tool call reads or writes."""
    keys = ("file_path", "notebook_path", "path")
    return [str(tool_input[k]) for k in keys if tool_input.get(k)]


def glob_hits_env(pattern: str) -> bool:
    """True when a Grep glob such as `**/.env*` would select a secrets file."""
    name = PurePosixPath(pattern).name.lower()
    return any(fnmatch(candidate, name) for candidate in (".env", ".env.local"))


def main() -> None:
    try:
        event = read_event()
    except BadEvent as exc:
        block(f"Blocked: {exc}. protect_files.py fails closed.")
    tool_input = event.get("tool_input") or {}
    if glob_hits_env(str(tool_input.get("glob") or "")):
        block("Blocked: this glob selects .env files, which may hold secrets.")
    root = project_dir()
    for target in targets(tool_input):
        reason = reason_to_block(
            event.get("tool_name", ""), relative_path(target, root), root
        )
        if reason:
            block(reason)


if __name__ == "__main__":
    main()
