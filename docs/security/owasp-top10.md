# OWASP Top 10 (2025) for Codebase Cartographer

How each risk applies to this project and the control that addresses it. The
`security-reviewer` agent (`.claude/agents/security-reviewer.md`) reviews every diff
against this table. Imported into `web/CLAUDE.md`.

| # | Risk | Where it shows up here | Control |
|---|------|------------------------|---------|
| A01 | Broken Access Control | Workspace/project pages and server actions; a member reading another workspace's snapshots | `requireUser()` first in every server action/page; role check (`ADMIN`/`MEMBER`) on the workspace from the DB, never from the client; queries always filter by `workspaceId` the user is a member of |
| A02 | Security Misconfiguration | Auth.js settings, Vercel env, verbose errors | `AUTH_SECRET` from env only; `AUTH_TRUST_HOST` only behind Vercel; no stack traces in responses; Next.js production build |
| A03 | Software Supply Chain Failures | npm and pip dependencies, GitHub Actions | `npm audit --audit-level=high` in CI; Dependabot (npm, pip, actions); lockfile committed; Gitleaks binary checksum-verified |
| A04 | Cryptographic Failures | Session tokens, OAuth secrets | Auth.js JWT signed with `AUTH_SECRET`; HTTPS only (Vercel); no secrets in code (Gitleaks pre-commit + CI) |
| A05 | Injection | Uploaded snapshot JSON, notes, paths shown in tables | Prisma parameterised queries only (no `$queryRawUnsafe`); snapshot validated at the boundary; React escaping; never `dangerouslySetInnerHTML`; CLI uses `subprocess` with argument lists, never `shell=True` |
| A06 | Insecure Design | Snapshot upload (size, shape), multi-tenant data | Size limit and schema validation before DB writes; tenant id derived server-side; threat-model notes in PRs (C.L.E.A.R. "Risk") |
| A07 | Authentication Failures | GitHub OAuth sign-in, callback redirects | Auth.js GitHub provider; `safeCallbackUrl()` blocks open redirects (`//evil`, `/\evil`); protected routes enforced in `proxy.ts` and again server-side |
| A08 | Software or Data Integrity Failures | Snapshot provenance, CI workflows | Snapshots record `uploadedById` and `generatedAt`; CodeQL `actions` scan for workflow injection; pinned action major versions |
| A09 | Security Logging and Alerting Failures | Failed uploads, auth errors | Server logs failed validation and auth errors without secrets or PII; CodeQL and Gitleaks results in GitHub Security tab |
| A10 | Mishandling of Exceptional Conditions | Malformed snapshots, git failures in the CLI | Validation returns typed errors, never throws raw input back; CLI turns git failures into `error: ...` + exit 1; fail closed on auth errors |
