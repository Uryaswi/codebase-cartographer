# Individual Reflection — Shan Meng

**What I built.** On Codebase Cartographer I owned the web app's foundation and most of its
production pipeline. My work included GitHub sign-in, the workspace and role model, snapshot upload,
and the analysis dashboard. I also set up CI/CD with security gates, the Claude Code hooks, the two
review agents and the `/create-pr` skill, plus the bonus work: fast-check property tests, Stryker
mutation testing, and an explain-risks agent built on the Claude Agent SDK. Uryaswi designed the
project and the issue plan and built the Python CLI that everything else depends on.

**The hardest moment.** I had write access to our repository but not admin access. That meant I
couldn't add secrets, connect Vercel, or configure OAuth, and those are exactly the things a
production deployment needs. I decided to work in a fork for anything that needed secrets or
deploys, and to merge everything back through a single reviewed pull request at the end. It worked,
but it taught me that team setup is part of engineering. Next time I would make sure both partners
have admin rights on day one, and that the deployment is not tied to one person's account.

**What Claude Code was good at, and where I had to steer.** Claude was strongest when the rules
were explicit. Our CLAUDE.md said analysis code must be pure, and every acceptance criterion
followed RED, GREEN, REFACTOR. With those rules, the TDD rhythm became almost mechanical, and the
commit history shows it. The most valuable pattern was the writer/reviewer split. A separate review
agent with fresh context found a race condition that could leave a workspace with no Admin, and
that slipped past the session that wrote the code. The AI review in CI caught that Dependabot pull
requests would fail without secrets.

I also had to steer. Early on, Claude committed work without asking, against my own rule, and I
had to correct it. Its first design for the Agent SDK feature let the agent read source files,
which broke our privacy requirement. A security review showed the path checks could be bypassed,
so we redesigned the agent to see only metrics. The lesson for me is that AI-generated code needs
the same skepticism as any teammate's code: tests, reviews, and tools like CodeQL and Stryker are
how you verify it, not trust.

**Engineering lessons.** The decision with the biggest payoff was keeping the analysis code pure.
Because functions take a list of commits and return results, we could run property-based tests and
mutation testing almost for free. Mutation testing then exposed a real bug: an exclude pattern from
a URL could crash the page, and another could hang the server for minutes. The second lesson is to
put rules in hooks rather than prompts. A prompt asks Claude not to read `.env`; a PreToolUse hook
makes it impossible.

**What I'd do next.** I would add the snapshot-comparison and file-ownership views we cut for time,
and a contract test between the Python exporter and the TypeScript parser. Personally, I want to
get better at reviewing AI output quickly: knowing which parts to trust, which to test, and when to
stop and redesign instead of patching.

*AI disclosure: drafted with Claude Code from the project history and reviewed by me.*
