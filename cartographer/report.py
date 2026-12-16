"""Format results for the terminal."""

import json
from dataclasses import asdict

from cartographer.models import Commit, CouplingResult, HotspotResult, KnowledgeResult

_HOTSPOT_COLUMNS = ("PATH", "REVISIONS", "CHURN", "SIZE", "SCORE")


def format_summary(commits: list[Commit]) -> str:
    """Totals for commits, authors, files, and the date range."""
    if not commits:
        return "No commits found."
    authors = {c.author for c in commits}
    files = {fc.path for c in commits for fc in c.changes}
    dates = [c.date for c in commits]
    lines = [
        f"Commits:      {len(commits)}",
        f"Authors:      {len(authors)}",
        f"Files:        {len(files)}",
        f"First commit: {min(dates).isoformat()}",
        f"Last commit:  {max(dates).isoformat()}",
    ]
    return "\n".join(lines)


def format_hotspots_table(results: list[HotspotResult]) -> str:
    """Aligned table: path left-aligned, numbers right-aligned."""
    if not results:
        return "No hotspots found."
    rows = [
        (r.path, str(r.revisions), str(r.churn), str(r.size), str(r.score))
        for r in results
    ]
    widths = [max(len(row[i]) for row in [_HOTSPOT_COLUMNS, *rows]) for i in range(5)]
    return "\n".join(_table_line(row, widths) for row in [_HOTSPOT_COLUMNS, *rows])


def _table_line(cells: tuple[str, ...], widths: list[int]) -> str:
    first, *numbers = cells
    parts = [first.ljust(widths[0])]
    parts += [
        cell.rjust(width) for cell, width in zip(numbers, widths[1:], strict=True)
    ]
    return "  ".join(parts)


def format_hotspots_json(results: list[HotspotResult]) -> str:
    return json.dumps([asdict(r) for r in results], indent=2)


_COUPLING_COLUMNS = ("FILE A", "FILE B", "SHARED", "DEGREE")
CROSS_MODULE_MARK = "⚠"


def format_coupling_table(results: list[CouplingResult]) -> str:
    """Aligned table; cross-module pairs are marked with ⚠ at the end."""
    if not results:
        return "No coupled files found."
    rows = [(r.file_a, r.file_b, str(r.shared), f"{r.degree}%") for r in results]
    widths = [max(len(row[i]) for row in [_COUPLING_COLUMNS, *rows]) for i in range(4)]
    lines = [_coupling_line(_COUPLING_COLUMNS, widths, "")]
    for row, result in zip(rows, results, strict=True):
        mark = CROSS_MODULE_MARK if result.cross_module else ""
        lines.append(_coupling_line(row, widths, mark))
    return "\n".join(lines)


def _coupling_line(cells: tuple[str, ...], widths: list[int], mark: str) -> str:
    a, b, *numbers = cells
    parts = [a.ljust(widths[0]), b.ljust(widths[1])]
    parts += [cell.rjust(w) for cell, w in zip(numbers, widths[2:], strict=True)]
    return "  ".join([*parts, mark]).rstrip()


def format_coupling_json(results: list[CouplingResult]) -> str:
    return json.dumps([asdict(r) for r in results], indent=2)


_KNOWLEDGE_COLUMNS = ("PATH", "REVS", "AUTHORS", "TOP AUTHOR", "SHARE")


def format_knowledge_table(results: list[KnowledgeResult]) -> str:
    """Aligned table: path and top author left-aligned, numbers right-aligned."""
    if not results:
        return "No knowledge silos found."
    rows = [
        (r.path, str(r.revs), str(r.authors), r.top_author, f"{r.share}%")
        for r in results
    ]
    table = [_KNOWLEDGE_COLUMNS, *rows]
    widths = [max(len(row[i]) for row in table) for i in range(5)]
    return "\n".join(_knowledge_line(row, widths) for row in table)


def _knowledge_line(cells: tuple[str, ...], widths: list[int]) -> str:
    path, revs, authors, top_author, share = cells
    parts = [
        path.ljust(widths[0]),
        revs.rjust(widths[1]),
        authors.rjust(widths[2]),
        top_author.ljust(widths[3]),
        share.rjust(widths[4]),
    ]
    return "  ".join(parts)


def format_knowledge_json(results: list[KnowledgeResult]) -> str:
    return json.dumps([asdict(r) for r in results], indent=2)


def format_export_json(doc: dict) -> str:
    """The carto-export/1 document as compact, key-sorted JSON."""
    return json.dumps(doc, sort_keys=True, separators=(",", ":"))
