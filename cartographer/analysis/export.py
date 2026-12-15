"""Build the carto-export/1 document (pure: commits and sizes in, dict out)."""

from collections.abc import Mapping

from cartographer.models import Commit


def build_export(
    commits: list[Commit], sizes: Mapping[str, int], *, generated_at: str
) -> dict:
    return {}
