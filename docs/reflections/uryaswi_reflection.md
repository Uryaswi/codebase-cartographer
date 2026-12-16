# Project 3 Reflection: Uryaswi

## 1. How I used Claude Code

Project 3 turned my offline `carto` CLI into Cartographer Web, a shared team dashboard. The pure Python core I built with Claude Code in HW4 and HW5 is what the web app ports: hotspots (F2), change coupling (F3, strict TDD) and knowledge risk (F4). For P3, I used Claude Code in four main ways:

- **Planning with the GitHub MCP.** I had Claude read the web PRD and turn it into 48 GitHub issues (#27–#74): one per acceptance criterion, a milestone per feature, and a Definition of Done for each.
- **A custom skill for the workflow.** I upgraded my `/tdd-criterion` skill to v3. It now covers the web stack (Vitest, ESLint, tsc) and makes edge cases and fast-check property tests part of the RED step. It also drops the compound shell logging that my permission rules kept blocking.
- **Subagents and hooks.** I added a `security-reviewer` agent (OWASP Top 10 plus our security policy) and a `test-writer` agent that writes only RED tests, so whoever implements a criterion isn't grading their own tests. I also added `clear-review` and `create-pr` skills, plus hooks that format on edit, protect key files, scan for secrets before commits and run tests when Claude stops.
- **Production checks.** With Claude, I wrote a smoke test that runs the read-only Playwright specs against the live Vercel site after each deploy, on every push to main, and hourly. It opens an issue if production breaks.

## 2. What worked well

**A PRD written as testable criteria.** Every requirement had numbered criteria, so Claude could generate the issue tracker straight from the PRD. During reviews it could also check a PR against one specific criterion instead of judging it by feel. The rule from F3 still held: if a criterion can't be written as a test, it isn't fully specified yet.

**Having Claude run the code, not just read it.** For each C.L.E.A.R. review, Claude made a fresh git worktree, ran `npm ci` and every check, and checked out the RED commit to prove it really failed. That found things a read-through would miss:

- In #99, `npm run typecheck` failed on a fresh clone, because `LayoutProps` only exists after `next typegen`.
- In #100, the RED commit really did fail 24 of 34 tests, so the TDD claim held up.

**Treating agent output as a lead, not a verdict.** I reproduced each finding from the security-reviewer agent before I reported it:

- `safeCallbackUrl` accepted `/\t/evil.com`. `new URL()` strips the tab, which gives `https://evil.com/`. It's only safe because Auth.js adds a second check.
- The CodeQL SARIF gate exits 0 when there are no result files, or when the threshold isn't a number.
- I also rejected some of the agent's line numbers. They pointed into the diff file, not the source.

**Permission rules as guardrails.** The deny rules for `git push`, `rm -rf`, `curl` and `.env` stopped several actions, and stopping was the right outcome every time.

## 3. What could have been done better with AI

- **Better context for subagents.** The wrong line numbers came from giving the security-reviewer a diff instead of source paths. Next time I'd pass it the changed files directly, and require each finding to include a command that reproduces it.
- **Sync before generating.** At least once, Claude started from a stale local `main` and produced work that already existed on the remote. A SessionStart hook or a first step in the skill that runs `git fetch` and lists open PRs and issues through the GitHub MCP would catch that before any code is written.
- **Permission rules that are precise, not just strict.** Denying `.env*` also blocked `web/.env.example`, so Claude couldn't check it in any review. A narrow allow rule for `.env.example` would keep real secrets protected without leaving that gap.
- **Building the guardrails into the skills.** My `/tdd-criterion` skill used compound shell commands that the permission rules then blocked, which cost a skill revision. Next time I'd write a skill with the deny list in mind from the start.
- **Automating the bookkeeping.** The `create-pr` skill should add `Closes #N` from the criterion being built, so the issue board stays accurate without anyone having to remember.
- **Testing production earlier.** I could have asked Claude for the live-site smoke test in the first deployment PR instead of near the end, since CI was only testing a local build until then.

## 4. What I'm taking forward

- Verify every AI or agent claim by reproducing it.
- Give subagents exact inputs (source files, not diffs) and ask for evidence with every finding.
- Make Claude sync with the remote before it starts work.
- Write permission rules that are as narrow as possible, and design skills around them.
- Have Claude set up production checks from the first deploy.
