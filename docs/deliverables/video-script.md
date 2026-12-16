# Video script (target 8 minutes; must be 5–10)

Requirements (#95): deployed app with **both roles**; Claude Code workflow showing **a skill
run, a hook blocking, an agent review and a CI run**; both partners appear or speak. If
Uryaswi can't record, say so in the video and in the issue.

**Before recording**
- Two browsers or profiles: **A** = Grace (Admin), **B** = a second GitHub account (Member).
  B must sign in to the app once, so Admin can add B by email.
- Create the snapshot now (`carto export --repo . --anonymize --exclude "*.lock" > snapshot.json`).
- Terminal at a large font size, in `~/carto-wt-agent/web` (or `web/` on main after merge).
- Tabs open: fork PR #7 (review comments), fork Actions run, `.claude/` folder in the editor.

| Time | Scene | Show | Say (short) |
|---|---|---|---|
| 0:00–0:40 | Hook | Title + README diagram | "Git history knows where the bugs are. Cartographer finds hotspots, hidden coupling and knowledge silos." |
| 0:40–1:30 | CLI | `carto hotspots --top 5`, `carto coupling`, `carto export --anonymize` | Formulas in one sentence each; export is the bridge to the web app. |
| 1:30–3:00 | Admin flow (browser A) | Sign in with GitHub → create workspace → create project → upload `snapshot.json` → Hotspots / Coupling (⚠ cross-module) / Knowledge tabs → change Min degree, URL updates | "Thresholds live in the URL: no re-upload, and the view is shareable." |
| 3:00–3:30 | Validation | Upload a broken file (e.g. edit `"schema"`) → field-specific errors | "Validated at the boundary before anything is stored." |
| 3:30–4:20 | Member role (browser B) | Admin adds B by email as Member → B sees the dashboard but **no upload form** and no member controls; B opens a workspace URL she isn't in → 404 | "Authorization is server-side; non-members can't even tell a workspace exists." |
| 4:20–5:00 | Hook blocking | In Claude Code: ask "read web/.env" → PreToolUse hook blocks it; edit a `.py` file → PostToolUse auto-formats | "Rules in hooks, not prompts." |
| 5:00–5:50 | Skill run | `/create-pr` changelog v1 → v2 table; scroll `p3-create-pr-v1-run1.txt` problems; PR #8 opened by v2 | "v1 would have opened the PR on the wrong repo; v2 came from a real run." |
| 5:50–6:40 | Agent review | Fork PR #7 comments: C.L.E.A.R. + security review → fix commit 8f53271 | "A reviewer with fresh context found a last-Admin race before merge." |
| 6:40–7:20 | Agent SDK (bonus) | `npm run explain -- --snapshot snapshot.json --repo .. --exclude 'docs/session-logs/*' --exclude 'web/package-lock.json' --out risk-report.md`, then open the report | "Read-only tools, guarded paths, USD budget cap." |
| 7:20–7:50 | CI + quality | Fork Actions run: Web, Security (Gitleaks, CodeQL, audit), Mutation testing; Stryker 89.96% | "Mutation testing found a crash any Member could trigger with a link." |
| 7:50–8:10 | Close | Sprint docs + team slide | Credit both partners; what's next (W6 compare, W7 ownership). |

**After recording:** upload as public or unlisted, put the URL on issue #95 and in the README.
