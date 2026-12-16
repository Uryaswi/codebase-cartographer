---
name: create-pr
description: Open a pull request for the current issue branch: run the checks, push, and create the PR from the repo template with the AI disclosure filled in and the issue linked. Use when the user asks to open, create or raise a PR.
argument-hint: "[#issue]"
---

# /create-pr (v1)

Open a PR for the current branch.

1. Run the checks: `pytest -q`, `ruff check .`, `ruff format --check .`.
   Stop if any fail.
2. Push the branch: `git push -u origin HEAD`.
3. Write the PR body from `.github/pull_request_template.md`:
   - "What & why": summarize the commits (`git log main..HEAD`) and add
     `Closes #<issue>` when an issue was given.
   - Tick the checklist items that are true.
   - AI disclosure: tool, % AI-generated, human review.
4. `gh pr create --base main --title "<conventional commit title>" --body-file <file>`
5. Report the PR URL.
