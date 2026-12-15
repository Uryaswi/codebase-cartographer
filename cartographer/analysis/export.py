"""Build the carto-export/1 document (pure: commits and sizes in, dict out)."""

from collections.abc import Mapping

from cartographer.models import Commit

SCHEMA = "carto-export/1"


def build_export(
    commits: list[Commit], sizes: Mapping[str, int], *, generated_at: str
) -> dict:
    return {
        "schema": SCHEMA,
        "generated_at": generated_at,
        "commits": [
            {
                "hash": c.hash,
                "date": c.date.isoformat(),
                "author": c.author,
                "changes": [
                    {"path": f.path, "added": f.added, "deleted": f.deleted}
                    for f in c.changes
                ],
            }
            for c in commits
        ],
        "sizes": dict(sizes),
    }
