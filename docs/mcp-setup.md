# MCP integration: GitHub MCP server

## Why GitHub
Cartographer's work items live as GitHub issues: F3 AC1–AC7 were #5–#11, and
F4 AC1–AC5 are #22–#26. Without an MCP server, Claude only sees an issue if I
paste it in or it shells out to `gh` and parses the text. The GitHub MCP server
gives Claude Code typed tools such as `issue_read`, `list_issues`,
`add_issue_comment` and `search_code`, so a workflow can start from an issue
number. The `/tdd-criterion` skill (v2) takes `#<issue>`, reads the issue
through the MCP, finds the PRD criterion the issue names, and drives
RED → GREEN → REFACTOR from there.

## Setup (how to reproduce)
Prerequisites: Claude Code ≥ 2.x, and either a GitHub CLI login (`gh auth login`)
or a fine-grained personal access token with **Issues: read** (add
**Issues: write** if you want Claude to comment) on this repository.

### Option A: private, local scope (what I used)
```bash
cd codebase-cartographer
claude mcp add --transport http github https://api.githubcopilot.com/mcp/ \
  --header "Authorization: Bearer $(gh auth token)"
claude mcp get github        # -> Status: ✔ Connected
```
Local scope stores the config, token included, in `~/.claude.json` under this
project only, never in the repository.

### Option B: shared, project scope (committed `.mcp.json`)
The repo ships a `.mcp.json` that reads the token from an environment
variable, so no secret is committed:
```json
{ "mcpServers": { "github": {
    "type": "http",
    "url": "https://api.githubcopilot.com/mcp/",
    "headers": { "Authorization": "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}" } } } }
```
```bash
export GITHUB_PERSONAL_ACCESS_TOKEN=$(gh auth token)   # or your PAT
claude            # approve the project server "github" when prompted
/mcp              # shows github: connected, with its tools
```
If you set up both options, the local-scope entry takes precedence.

### Verify
```bash
claude mcp list | grep github   # github: https://api.githubcopilot.com/mcp/ (HTTP) - ✔ Connected
```
MCP tools load when a session starts. After `claude mcp add`, start a new
session, or run headless, as in the demo below.

## Demonstrated workflow: issue → TDD commits
```bash
claude -p "/tdd-criterion #23" --output-format stream-json --verbose \
  --permission-mode acceptEdits \
  --allowedTools "mcp__github__issue_read" "Bash(pytest *)" "Bash(ruff *)" \
                 "Bash(git add *)" "Bash(git commit *)" ...
```
`--allowedTools` lists read-only GitHub tools only, so the headless agent
cannot comment on, close or edit issues. The full annotated transcript is in
`docs/session-logs/hw5-mcp-demo-F4-AC2.md`.

## Safety notes
- Never commit a literal token: `.mcp.json` uses `${GITHUB_PERSONAL_ACCESS_TOKEN}`.
- `.claude/settings.json` still denies `git push`. Writing tools such as
  commenting or closing issues need an explicit allow or a prompt each time.
- To remove the server: `claude mcp remove github -s local`.
