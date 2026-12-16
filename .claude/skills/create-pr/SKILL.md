---
name: create-pr
description: Open a pull request for the current issue branch: run the checks for the areas it changes (Python and/or web), hand the push to the user, then create the PR on the right repository from the template with AI disclosure, security review and issue links. Use when the user asks to open, create or raise a PR.
argument-hint: "[#issue ...]"
---

# /create-pr (v2)

Open a PR for the current branch. Never push yourself: project settings deny
`git push`, by design. The user pushes; you prepare everything around it.

## 0. Target
- Repository for PRs: the remote named `fork` if it exists (Vercel, CI secrets),
  else `origin`. Get `<owner/repo>` with
  `gh repo view "$(git remote get-url <remote>)" --json nameWithOwner -q .nameWithOwner`;
  never print or log the raw remote URL (it may contain a token).
- Issues live in `Uryaswi/codebase-cartographer`. Link them as
  `Refs Uryaswi/codebase-cartographer#N` (a PR in another repository cannot
  `Closes` them).
- Base branch: `main`. Changes: `git diff --name-only <remote>/main...HEAD`.

## 1. Checks for what changed (stop on any failure)
- Any `*.py` or `tests/`: `pytest -q`, `ruff check .`, `ruff format --check .`
  (use `.venv/bin/` if present).
- Anything under `web/`: from `web/`, `npm run lint`, `npm run format:check`,
  `npm run typecheck`, `npm test`.
- In a git worktree without `.venv` or `web/node_modules`, say so and use the
  main checkout's tools; an environment failure is not a code failure.

## 2. Security review
Run the `security-reviewer` agent on `git diff <remote>/main...HEAD`.
- A secret or credential in ANY commit of the branch: stop. Do not ask for the
  push. Tell the user to rotate it and remove it from the branch history
  (a rebase or squash they run), then review again. A follow-up commit that
  deletes it is not enough: the push would publish the history.
- Fix other CRITICAL/HIGH findings. If anything changed, run the review again.
- MEDIUM/LOW left open: count them for the PR body; ask the user before
  writing their details into a public PR.

## 3. Push (user)
Ask the user to run exactly: `git push -u <remote> <branch>`, and wait.
Confirm the pushed head is the reviewed commit: the SHA from
`git ls-remote --heads <remote> <branch>` must equal `git rev-parse HEAD`.
Stop if it differs.

## 4. PR body
Fill `.github/pull_request_template.md`:
- What & why: from `git log <remote>/main..HEAD`, plus the `Refs` lines.
- How it was built: tick TDD only if a RED commit precedes its GREEN commit;
  name the worktree if one was used.
- Checks: fill the Python and/or Web section for what changed, with the
  actual numbers from step 1; write "No Python/web changes" for the other.
- Security: the step 2 verdict and the count of open findings by severity.
- AI disclosure: tool/model, honest % AI-generated, what the human reviewed.
End with the attribution line from the session instructions, if any.

## 5. Create and report
`gh pr create -R <owner/repo> --base main --head <branch> --title "<type(scope): summary>" --body-file <file>`
Report the URL and offer to run the `clear-reviewer` agent on it (writer/reviewer).
GitHub's macOS runners sometimes queue and get cancelled: a "cancelled" job with no
steps is infrastructure, not a test failure. Say so instead of "CI failed".
