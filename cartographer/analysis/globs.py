"""Shared --exclude glob matching for all analyses."""

from collections.abc import Sequence
from fnmatch import fnmatch


def is_excluded(path: str, patterns: Sequence[str]) -> bool:
    """True when path matches any of the fnmatch-style patterns."""
    return any(fnmatch(path, pattern) for pattern in patterns)
