# Reflection outline: Grace (for `docs/reflections/grace.md`, ≥500 words, written by Grace)

This is only an outline of prompts and facts to draw on. The reflection itself must be in your
own words, committed by you (#96).

1. **What I built and why it mattered** (~80 words)
   - Your part: web app foundation and auth, CI/CD and security gates, hooks, review agents,
     `/create-pr`, dashboard, bonus items.
   - Facts: 6 PRs in the original repo, 10 in the fork; production at
     codebase-cartographer-silk.vercel.app.

2. **The hardest moment: finishing solo** (~120 words)
   - Partner unreachable; the repo owner offline means no secrets, Vercel or OAuth.
   - The fork decision. What would you do differently on team setup? (Shared admin from day 1?)

3. **What Claude Code was good at, and where I had to steer** (~120 words)
   - Good: strict TDD rhythm; review agents catching real bugs (last-Admin race); Stryker →
     glob crash.
   - Steering: the commit-before-asking slip; Agent SDK too big for Vercel; your
     no-co-author-trailer rule remembered across context resets.
   - Your view: how much should a student rely on AI-generated code, and how did you verify it?

4. **Engineering lessons** (~120 words)
   - Pure core → testability. Hooks vs prompts. Fresh-context review.
   - Pick one concrete example and explain it in your words.

5. **What I'd do next / growth** (~80 words)
   - W6/W7, contract test between Python export and TS parser, merge back and work with Uryaswi.
   - One skill you want to get better at.
