"""PreToolUse hook (#80): refuse edits to protected files.

Blocks with exit 2 and a reason on stderr:
- Read/Edit/Write of `.env` and `.env.*` (except `.env.example`): secrets.
- Edit/Write of an EXISTING migration under `prisma/migrations/`: applied
  migrations are immutable; schema changes need a new migration.
- Edit/Write of lockfiles: change dependencies with the package manager instead.
"""

from __future__ import annotations

from pathlib import Path, PurePosixPath

from hooklib import block, project_dir, read_event, relative_path

WRITE_TOOLS = {"Edit", "Write", "MultiEdit", "NotebookEdit"}
LOCKFILES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "uv.lock",
}


def is_env_file(rel: str) -> bool:
    name = PurePosixPath(rel).name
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


def main() -> None:
    event = read_event()
    tool = event.get("tool_name", "")
    file_path = (event.get("tool_input") or {}).get("file_path") or (
        event.get("tool_input") or {}
    ).get("notebook_path")
    if not file_path:
        return
    root = project_dir()
    reason = reason_to_block(tool, relative_path(file_path, root), root)
    if reason:
        block(reason)


if __name__ == "__main__":
    main()
