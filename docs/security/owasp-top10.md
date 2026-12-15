# OWASP Top 10 (2025) for Codebase Cartographer

How each risk applies to this project, the control that addresses it, and whether
that control is **in place** today or **planned** (with its issue). The
`security-reviewer` agent (`.claude/agents/security-reviewer.md`) reviews every diff
against this table: a PR that implements a planned control must update its status.
Imported into `web/CLAUDE.md`. Issue numbers refer to Uryaswi/codebase-cartographer.

| # | Risk | Where it shows up here | Control | Status |
|---|------|------------------------|---------|--------|
| A01 | Broken Access Control | `/w` pages, server actions; a member reading another workspace's snapshots | `proxy.ts` redirects anonymous `/w/*`; `requireUser()` before any data access (`w/page.tsx`). Workspace membership + `ADMIN`/`MEMBER` role checked from the DB; queries filter by the member's `workspaceId` | In place: `requireRole()` in `src/server/access.ts` (#52–#55); tested in `tests/unit/server/upload-action.test.ts` |
| A02 | Security Misconfiguration | Auth.js settings, env, error pages | `AUTH_SECRET` from env only (CI and E2E use throwaway values); `AUTH_TRUST_HOST=true` on Vercel, in CI and in Playwright (all behind a known host); production build hides stack traces | In place |
| A03 | Software Supply Chain Failures | npm and pip dependencies, GitHub Actions | `npm audit --audit-level=high` gate in CI (#85); Dependabot for npm, pip, actions; lockfile committed; Gitleaks binary checksum-verified | In place |
| A04 | Cryptographic Failures | Session tokens, OAuth secrets | Auth.js JWT signed with `AUTH_SECRET`; HTTPS only (Vercel); Gitleaks pre-commit + full-history CI scan (#87); PreToolUse hook blocks Claude from reading any `.env*` (#80) | In place |
| A05 | Injection | Uploaded snapshot JSON, notes, paths in tables, CLI | Prisma queries only (no `$queryRawUnsafe`); React escaping, never `dangerouslySetInnerHTML`; CLI uses `subprocess` with argument lists, never `shell=True`. Snapshot path validation (no absolute, `..`, NUL, >1024 chars) | In place: `parseSnapshot()` (#31–#34) |
| A06 | Insecure Design | Snapshot upload (size, shape), multi-tenant data | Reject documents >5 MB or >50,000 commits before full parsing; schema validation before DB writes; tenant id derived server-side; threat notes in each PR's C.L.E.A.R. "Risk" | In place: size/shape checks before any write (#34, #36); workspace from membership (#53) |
| A07 | Authentication Failures | GitHub OAuth sign-in, callback redirects | Auth.js GitHub provider; `safeCallbackUrl()` blocks open redirects (`//evil`, `/\evil`); protected routes enforced in `proxy.ts` and again server-side | In place (#76) |
| A08 | Software or Data Integrity Failures | Snapshot provenance, CI workflows | Snapshot rows record `uploadedById` and `generatedAt`; CodeQL `actions` scan for workflow injection (#86). Actions use major-version tags (`@v4`, `@v7`), not commit SHAs: accepted risk, Dependabot tracks updates | In place (tags not SHA-pinned) |
| A09 | Security Logging and Alerting Failures | Failed uploads, auth errors | CodeQL and Gitleaks results in the GitHub Security tab. Server-side logging of failed validation and auth errors without secrets or PII | Scanning: in place. App logging: rejected uploads logged with counts only (#36) |
| A10 | Mishandling of Exceptional Conditions | Malformed snapshots, git failures | CLI turns git failures into `error: ...` + exit 1; auth fails closed (`UnauthenticatedError` → redirect). Snapshot validation returns field-specific errors, never echoes raw input | In place (#32) |
