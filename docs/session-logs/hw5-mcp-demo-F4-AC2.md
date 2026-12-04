# MCP demo: `/tdd-criterion #23`, driven by the GitHub MCP (skill v2, real task 2)

**Task:** implement F4 AC2 (top-author tie-break), starting from GitHub
issue [#23](https://github.com/Uryaswi/codebase-cartographer/issues/23) and not from the PRD text.
**When:** 2026-12-04. **Skill version:** v2 (`.claude/skills/tdd-criterion/SKILL.md`).

**Command** (a fresh headless Claude Code session, so the newly added MCP server
loads at startup; the GitHub tools allowed are read-only):
```bash
claude -p "/tdd-criterion #23" --output-format stream-json --verbose \
  --permission-mode acceptEdits \
  --settings '{"attribution":{"commit":"","pr":""},"includeCoAuthoredBy":false}' \
  --allowedTools "mcp__github__issue_read" "mcp__github__get_issue" "mcp__github__get_me" \
    "Bash(git remote get-url *)" "Bash(pytest *)" "Bash(ruff *)" "Bash(git add *)" \
    "Bash(git commit *)" "Bash(git log *)" ...
```

## Annotations (what to look for)
1. **Init:** the `github` MCP server shows `connected` (local scope), with about 46 tools.
2. **Steps [1]–[3]:** following v2 step 0, Claude gets owner/repo from
   `git remote get-url origin`, then calls **`mcp__github__issue_read`**
   (`method: get, issue_number: 23`). The issue body names *F4 AC2* and quotes it.
3. It reads the later ACs (AC3 defaults) and keeps passing `min_revs=1, min_share=0`
   (v2 fix #4).
4. **RED is valid:** `2 failed, 69 passed`, and both failures are `AssertionError`s
   (`'Zed' != 'Ada'`, `'Mia' != 'Bob'`), not an ImportError (v2 fix #1). The
   third test passes on purpose, as a guard.
5. It runs ruff before every commit (v2 fix #2), and stages only that step's paths.
6. Commits `29f25ac`, `213b9ac`, `0acc046` are authored by the user, carry
   `Refs #23`, and have no attribution trailer (v2 fix #6).
7. At the end it *offers* to comment the hashes on #23 via the MCP and does not
   do it unasked.
8. **Friction found (input for v3):** 5 Bash calls were denied in headless mode
   because v2's "append output to the log" step pushed Claude toward compound
   shell commands (`source …`, `{ …; } > log`, `| tee`). Claude recovered by
   running plain `pytest -q` and writing the log with Write/Edit.

---

## Transcript (generated from the stream-json output; long tool results truncated)

**Session init:** MCP server `github` status **connected** (source: local), 46 GitHub tools exposed, e.g. `mcp__github__add_comment_to_pending_review`, `mcp__github__add_issue_comment`, `mcp__github__add_reply_to_pull_request_comment`, `mcp__github__create_branch`, `mcp__github__create_or_update_file`, `mcp__github__create_pull_request`, `mcp__github__create_repository`, `mcp__github__delete_file` ...

**[1] `ToolSearch`**
```
{"query": "select:mcp__github__issue_read"}
```

```

```

**[2] `Bash`**
```
git remote get-url origin && git log --oneline -8 && ls docs/session-logs tests/unit
```

```
https://github.com/Uryaswi/codebase-cartographer.git
be67b2e feat(skill): /tdd-criterion v2 - valid RED, lint gate, issue input, session log
82e4a07 refactor(knowledge): extract _commits_per_author and _to_result helpers
fe0d230 feat(knowledge): GREEN - AC1 author statistics per file
73915b2 test(knowledge): RED - AC1 author statistics per file
a59b166 feat(skill): add /tdd-criterion skill v1
2caca48 docs: define F4 knowledge-risk acceptance criteria
7ae2580 docs: add demo output, annotated session log, reflection, and README
93ccae0 feat(cli): add carto coupling command with table and JSON output
docs/session-logs:
annotated-session-log.md
demo-requests.txt
hw5-skill-v1-run-F4-AC1.txt
part2-hotspots.txt
part3-tdd-test-runs.txt
screenshots

tests/unit:
__init__.py
__pycache__
test_coupling.py
test_gitlog.py
test_hotspots.py
test_knowledge.py
test_report.py
```

**[3] `mcp__github__issue_read`**
```
{"method": "get", "owner": "Uryaswi", "repo": "codebase-cartographer", "issue_number": 23}
```
**[4] `Read`**
```
{"file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py"}
```

```
1	"""Knowledge risk / bus factor analysis (PRD F4). Pure: list[Commit] in, results out."""
2	
3	from collections import Counter, defaultdict
4	
5	from cartographer.models import Commit, KnowledgeResult
6	
7	
8	def analyze_knowledge(
9	    commits: list[Commit], *, min_revs: int = 3, min_share: int = 80
10	) -> list[KnowledgeResult]:
11	    return [
12	        _to_result(path, counts)
13	        for path, counts in _commits_per_author(commits).items()
14	    ]
15	
16	
17	def _commits_per_author(commits: list[Commit]) -> dict[str, Counter[str]]:
18	    """For each file, how many commits each author made to it (once per commit)."""
19	    by_file: dict[str, Counter[str]] = defaultdict(Counter)
20	    for commit in commits:
21	        for path in {change.path for change in commit.changes}:
22	            by_file[path][commit.author] += 1
23	    return by_file
24	
25	
26	def _to_result(path: 
```

**[5] `Read`**
```
{"file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/tests/unit/test_knowledge.py"}
```

```
1	from datetime import date
2	
3	from cartographer.analysis.knowledge import analyze_knowledge
4	from cartographer.models import Commit, FileChange, KnowledgeResult
5	
6	
7	def make_commit(author: str, *paths: str) -> Commit:
8	    return Commit(
9	        hash="abc1234",
10	        date=date(2026, 1, 1),
11	        author=author,
12	        changes=tuple(FileChange(path, 1, 0) for path in paths),
13	    )
14	
15	
16	def _by_path(commits: list[Commit]) -> dict[str, KnowledgeResult]:
17	    results = analyze_knowledge(commits, min_revs=1, min_share=0)
18	    return {r.path: r for r in results}
19	
20	
21	# a.py: Ada x3, Bob x1 -> 4 revs, 2 authors, Ada owns 75%.
22	ADA_OWNS_A = [
23	    make_commit("Ada", "a.py"),
24	    make_commit("Ada", "a.py", "b.py"),
25	    make_commit("Ada", "a.py"),
26	    make_commit("Bob", "a.py", "b.py"),
27	]
28	
29	
30	def test_result_reports_all_author_stati
```


```
issue #23 "F4 AC2: Top-author tie-break" state=open labels=['enhancement', 'tdd', 'area:knowledge']
From docs/PRD.md F4.

> **AC2 — Top-author tie-break.** When several authors share the highest commit count for a file, `top_author` is the alphabetically smallest name.

Build with `/tdd-criterion #<this issue>`.
```

**[6] `Bash`**
```
source .venv/bin/activate && LOG=docs/session-logs/hw5-F4-AC2.txt && {
echo "=== /tdd-criterion v2 — F4 AC2 Top-author tie-break — RESOLVE ==="
echo "Issue #23 (via GitHub MCP issue_read): F4 AC2: Top-author tie-break"
echo "> AC2 — Top-author tie-break. When several authors share the highest commit count for a file, top_author is the alphabetically smallest name."
echo "Current impl: Counter.most_common(1) -> ties broken by insertion order, not name."
echo "\$ pytest -q   (baseline)"
pytest -q 2>&1 | tail -3
echo; } > $LOG; cat $LOG
```
_denied/error:_ 
```
Contains brace with quote character (expansion obfuscation)
```

**[7] `Write`**
```
{"file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/docs/session-logs/hw5-F4-AC2.txt"}
```

```
File created successfully at: /Users/uryaswibhowmick/Downloads/codebase-cartographer/docs/session-logs/hw5-F4-AC2.txt (file state is current in your context — no need to Read it back)
```

**[8] `Bash`**
```
source .venv/bin/activate && (echo '$ pytest -q   (baseline)'; pytest -q 2>&1 | tail -3; echo) | tee -a docs/session-logs/hw5-F4-AC2.txt
```
_denied/error:_ 
```
This command can't be checked before it runs
```

**[9] `Bash`**
```
source .venv/bin/activate && pytest -q 2>&1 | tail -3
```
_denied/error:_ 
```
'source' evaluates arguments as shell code
```

**[10] `Bash`**
```
.venv/bin/pytest -q 2>&1 | tail -3
```
_denied/error:_ 
```
This Bash command contains multiple operations. The following part requires approval: .venv/bin/pytest -q 2>&1
```

**[11] `Bash`**
```
.venv/bin/pytest -q
```
_denied/error:_ 
```
This command requires approval
```

**[12] `Bash`**
```
pytest -q
```

```
....................................................................     [100%]
68 passed in 3.70s
```

> **Claude:** Baseline is 68 tests passing. Writing the RED tests next.

**[13] `Edit`**
```
{"replace_all": false, "file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/tests/unit/test_knowledge.py"}
```

```
The file /Users/uryaswibhowmick/Downloads/codebase-cartographer/tests/unit/test_knowledge.py has been updated successfully. (file state is current in your context — no need to Read it back)
```

**[14] `Bash`**
```
pytest -q
```
_denied/error:_ 
```
Exit code 1
...............................................................FF......  [100%]
=================================== FAILURES ===================================
___________ test_tied_top_authors_pick_alphabetically_smallest_name ____________

    def test_tied_top_authors_pick_alphabetically_smallest_name() -> None:
        commits = [
            make_commit("Zed", "t.py"),
            make_commit("Zed", "t.py"),
            make_commit("Ada", "t.py"),
            make_commit("Ada", "t.py"),
        ]
        result = _by_path(commits)["t.py"]
>       assert (result.top_author, result.top_commits, result.share) == ("Ada", 2, 50)
E       AssertionError: assert ('Zed', 2, 50) == ('Ada', 2, 50)
E         
E         At index 0 diff: 'Zed' != 'Ada'
E         Use -v to get more diff

tests/unit/test_knowledge.py:72: AssertionError
____________ test_three_way_tie_picks_alphabetical
```

> **Claude:** Valid RED: 2 assertion failures, 69 passed. The third test passes on purpose. It guards against a GREEN that sorts by name and ignores commit counts. Lint check, then log and commit:

**[15] `Bash`**
```
ruff check . && ruff format --check .
```

```
All checks passed!
28 files already formatted
```

**[16] `Edit`**
```
{"replace_all": false, "file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/docs/session-logs/hw5-F4-AC2.txt"}
```

```
The file /Users/uryaswibhowmick/Downloads/codebase-cartographer/docs/session-logs/hw5-F4-AC2.txt has been updated successfully. (file state is current in your context — no need to Read it back)
```

**[17] `Bash`**
```
git add tests/unit/test_knowledge.py docs/session-logs/hw5-F4-AC2.txt && git commit -q -m "test(knowledge): RED - AC2 top-author tie-break" -m "Refs #23" && git log --oneline -1
```

```
29f25ac test(knowledge): RED - AC2 top-author tie-break
```

> **Claude:** GREEN — minimum change: choose the author with the highest count, breaking ties by name.

**[18] `Edit`**
```
{"replace_all": false, "file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py"}
```

```
The file /Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py has been updated successfully. (file state is current in your context — no need to Read it back)
```

**[19] `Bash`**
```
pytest -q && ruff check . && ruff format --check .
```

```
.......................................................................  [100%]
71 passed in 5.89s
All checks passed!
28 files already formatted
```

**[20] `Bash`**
```
cat >> docs/session-logs/hw5-F4-AC2.txt <<'EOF'

=== /tdd-criterion v2 — F4 AC2 Top-author tie-break — GREEN ===
cartographer/analysis/knowledge.py, _to_result:
-    top_author, top_commits = counts.most_common(1)[0]
+    top_author, top_commits = min(counts.items(), key=lambda kv: (-kv[1], kv[0]))

$ pytest -q && ruff check . && ruff format --check .
71 passed in 5.89s
All checks passed!
28 files already formatted
EOF
git add cartographer/analysis/knowledge.py docs/session-logs/hw5-F4-AC2.txt && git commit -q -m "feat(knowledge): GREEN - AC2 top-author tie-break" -m "Refs #23" && git log --oneline -1
```

```
213b9ac feat(knowledge): GREEN - AC2 top-author tie-break
[This command modified 1 file you've previously read: docs/session-logs/hw5-F4-AC2.txt. Call Read before editing.]
```

**[21] `Edit`**
```
{"replace_all": false, "file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py"}
```

```
The file /Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py has been updated successfully. (file state is current in your context — no need to Read it back)
```

**[22] `Edit`**
```
{"replace_all": false, "file_path": "/Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py"}
```

```
The file /Users/uryaswibhowmick/Downloads/codebase-cartographer/cartographer/analysis/knowledge.py has been updated successfully. (file state is current in your context — no need to Read it back)
```

**[23] `Bash`**
```
pytest -q && ruff check . && ruff format --check . && git diff --stat
```

```
.......................................................................  [100%]
71 passed in 4.01s
All checks passed!
28 files already formatted
 cartographer/analysis/knowledge.py | 8 +++++++-
 1 file changed, 7 insertions(+), 1 deletion(-)
```

**[24] `Bash`**
```
cat >> docs/session-logs/hw5-F4-AC2.txt <<'EOF'

=== /tdd-criterion v2 — F4 AC2 Top-author tie-break — REFACTOR ===
Extracted _top_author(counts) -> tuple[str, int] with a docstring stating the
tie-break rule; replaces the opaque kv[1]/kv[0] lambda in _to_result.
No behavior change; tests untouched. CLAUDE.md check: pure, type hints,
keyword-only options, integer math, functions < 30 lines.

$ pytest -q && ruff check . && ruff format --check .
71 passed in 4.01s
All checks passed!
28 files already formatted
EOF
git add cartographer/analysis/knowledge.py docs/session-logs/hw5-F4-AC2.txt && git commit -q -m "refactor(knowledge): extract _top_author helper for tie-break rule" -m "Refs #23" && g
```

```
0acc046 refactor(knowledge): extract _top_author helper for tie-break rule
213b9ac feat(knowledge): GREEN - AC2 top-author tie-break
29f25ac test(knowledge): RED - AC2 top-author tie-break
[This command modified 1 file you've previously read: docs/session-logs/hw5-F4-AC2.txt. Call Read before editing.]
```

> **Claude:** F4 AC2 (issue #23) is finished. When several authors are tied for the most commits on a file, `top_author` is now the alphabetically smallest name. I made three local commits, each with `Refs #23` in the body and no attribution trailer. Nothing was pushed.

| Step | Commit | Tests |
|---|---|---|
| RED | `29f25ac` test(knowledge): RED - AC2 top-author tie-break | 2 failed, 69 passed (both failures were wrong-value assertions, e.g. `'Zed' != 'Ada'`) |
| GREEN | `213b9ac` feat(knowledge): GREEN - AC2 top-author tie-break | 71 passed, ruff check and format check pass |
| REFACTOR | `0acc046` refactor(knowledge): extract _top_author helper for tie-break rule | 71 passed, ruff check and format check pass |

- **Cause:** the old code used `Counter.most_common`, which settles ties by whoever committed first, not by name.
- **Fix:** pick the author with the most commits, and break ties by name.
- **Refactor:** I moved that rule into a named `_top_author` helper in `cartographer/analysis/knowledge.py`, so it isn't hidden in a lambda.
- **Tests:** the three new tests call the existing `_by_path` helper, which passes `min_revs=1, min_share=0`, so AC3's default thresholds won't break them later.
  - Two cover the tie-break rule: a two-way tie and a three-way tie.
  - The third passed during RED on purpose. It checks that an author with more commits still wins over a tie lower down, so a fix that sorted by name alone would fail it.

Session log: `docs/session-logs/hw5-F4-AC2.txt`

Want me to post these commit hashes as a comment on issue #23?

**Result:** success, 25 turns, 5 permission denials, cost $0.53
