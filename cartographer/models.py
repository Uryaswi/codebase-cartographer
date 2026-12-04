"""Immutable data models shared across the package."""

from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class FileChange:
    path: str
    added: int
    deleted: int


@dataclass(frozen=True)
class Commit:
    hash: str
    date: date
    author: str
    changes: tuple[FileChange, ...]


@dataclass(frozen=True)
class HotspotResult:
    path: str
    revisions: int
    churn: int
    size: int
    score: int


@dataclass(frozen=True)
class CouplingResult:
    file_a: str
    file_b: str
    shared: int
    revs_a: int
    revs_b: int
    degree: int
    cross_module: bool


@dataclass(frozen=True)
class KnowledgeResult:
    path: str
    revs: int
    authors: int
    top_author: str
    top_commits: int
    share: int
