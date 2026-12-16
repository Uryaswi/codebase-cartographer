## What & why
<!-- Closes #N (or Refs owner/repo#N). Which PRD feature / acceptance criterion? -->

## How it was built
- [ ] Explore → Plan → Implement → Commit (plan in `docs/plans/`)
- [ ] Strict TDD: RED commit precedes GREEN commit for each criterion
- [ ] Built in a worktree / parallel branch (`git worktree`)
- [ ] Other

## Checks
Python (`cartographer/`)
- [ ] `pytest -q` passes
- [ ] `ruff check .` and `ruff format --check .` clean
- [ ] No subprocess or file I/O added under `cartographer/analysis/`
- [ ] No new runtime dependencies

Web (`web/`)
- [ ] `npm run lint`, `npm run format:check`, `npm run typecheck`
- [ ] `npm test` (coverage ≥ 70%) and `npm run e2e`
- [ ] Preview deploy checked: <!-- Vercel preview URL -->

## Security (Definition of Done)
- [ ] Input validated at the boundary; authorization checked server-side
- [ ] No secrets in code; no `dangerouslySetInnerHTML`
- [ ] `security-reviewer` agent run on the diff; findings resolved or justified (link/paste)

## AI disclosure
- **Tool / model:** <!-- e.g. Claude Code (Claude Opus) -->
- **% AI-generated:** <!-- estimate, e.g. ~80% -->
- **Human review applied:** <!-- what the author checked, ran, or rewrote -->

## C.L.E.A.R. review (reviewer fills in, or the `clear-reviewer` agent posts it)
- [ ] **C**ontext: solves the linked issue; acceptance criteria met
- [ ] **L**ogic: main path correct
- [ ] **E**dge cases: empty, single, ties, boundaries, bad input, wrong role
- [ ] **A**rchitecture: follows CLAUDE.md conventions
- [ ] **R**isk: security, data, deploy/migration
