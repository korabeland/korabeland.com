# ADR: Visual approval policy — pictures compared on GitHub, advisory local baselines

**Date:** 2026-07-10 · **Status:** accepted (amended 2026-07-11 twice; **superseded in part 2026-07-12** — the human "UI Tests" gate was never wired and is abandoned; see Amendment (c); **Chromatic replaced 2026-12-24**, see Amendment (d)) · **Origin:** [site health remediation](../plans/2026-07-10-001-fix-site-health-remediation-plan.md) (owner-approved gate decision)

## Decision

> **Superseded in part (2026-07-12):** the human "UI Tests" required-check model described below was never completed and is abandoned. Chromatic is now a published visual record reviewed by the AI agent, with no human approval gate. See **Amendment (c)**.
>
> **Superseded in part (2026-12-24):** Chromatic is replaced by a comparison that runs in this repo's own CI. Where the text below names Chromatic, it is history. See **Amendment (d)**.

**Chromatic is the single authoritative visual approval mechanism.** The
**Chromatic GitHub App's `UI Tests` commit status is the required check**: an
unapproved visual diff holds it red and blocks the merge; approving the diff
in the Chromatic web UI flips it green with **no CI re-run**. Chromatic renders
in its own cloud, so the baseline is platform-independent by construction.

**Amendment 2026-07-11 (a) — the gate moved out of `verify-all` into its own
CI job.** Originally the Chromatic step ran inside `verify-all`, so every
approval (and every Chromatic-side outage) cost a full ~9-minute suite re-run
— a Capture Cloud incident on 2026-07-10 blocked a fully-approved PR this way.
The publish step moved to a dedicated `chromatic` job that consumes the
Playwright page archives via artifact from `verify-all`, so an outage can't
hold the rest of CI hostage.

**Amendment 2026-07-11 (b) — the App's `UI Tests` status is the required
check; the CLI runs `--exit-zero-on-changes`.** The Chromatic GitHub App was
installed on the repo (verified 2026-07-11 — a `Chromatic.com` check-suite now
registers on new commits, absent before install). Its `UI Tests` status is now
the required branch-protection check in place of the CI `chromatic` job's exit
code. The CI job therefore only *publishes* the build: its `npx chromatic
--playwright` runs with `--exit-zero-on-changes` so visual diffs don't fail the
job (the App holds the block), while a genuine publish failure still exits
non-zero. This is what makes UI approval flip the gate green without any CI
re-run — the goal that motivated amendment (a). `--exit-zero-on-changes` is now
legitimate *because* a separate required status carries the block; it must not
be added while the App's status is not required, as that would remove the only
gate.

**Amendment 2026-07-12 (c) — the human `UI Tests` gate is abandoned; the AI agent is the visual reviewer, and `chromatic` is no longer a required check.** The branch-protection switch amendment (b) describes (making the App's `UI Tests` the required check) was attempted on `ci/chromatic-app-required-check` and never landed — that run was cancelled, so main still required the CI `chromatic` **publish** job, not `UI Tests`. Combined with `--exit-zero-on-changes`, that left no enforced visual gate at all (exactly what (b) warned against). The owner does not perform routine visual reviews, so rather than finish the human gate, the policy is inverted deliberately:

- **Chromatic is a published visual record, reviewed by the AI agent — not a human gate.** On any change that can alter a rendered page, the agent reviews the diff (from the Chromatic build or a local capture) and flags only genuine regressions to the owner. No `UI Tests` status is required; the App may stay installed but does not gate merges.
- **`chromatic` runs on every PR as part of the pipeline but is NOT a required check** (dropped from branch protection 2026-07-12). It publishes the visual record for the agent to review; a Chromatic outage or publish failure can therefore never block a merge — it surfaces as a failed *non-blocking* job the agent notices as "no record this time." `--exit-zero-on-changes` is retained (visual diffs never fail the job either). `verify-all` is the only required status check. Devin Review is an optional, non-blocking reviewer that reviews when a PR opens, but not later pushes or Dependabot PRs.
- Rule 1 below (never blind-reseed a baseline) still binds the agent's review: a diff is understood before any baseline moves.

**Amendment 2026-12-24 (d) — CI compares the pictures itself; Chromatic is removed.** The record had stopped covering most of the site. Every page is pictured at 375, 768, 1280 and 1920 px, but the Chromatic archive named its files by page only, so the four widths overwrote each other and one width per page survived by chance. In one run, 84 page pictures became 21 stories. The free plan also ran out: it includes [5,000 snapshots a month](https://www.chromatic.com/docs/billing/), then pauses until the next month. Four widths take 80 snapshots a run at 20 pages, and December had 212 runs by the 24th, about 17,000 snapshots.

- **What replaces it.** The `browser` parts save each page at each width. `base-pictures` takes the same pictures of the base branch, from its own code, in the same run. `pictures` compares the two sets and posts one pull request comment naming each page and width that differs; later pushes update that comment. The pictures that differ can be downloaded for 14 days.
- **Why not the committed baselines.** They are macOS renders, and Linux draws text differently. Comparing two sets drawn in the same run on the same kind of machine needs no tolerance, so every changed pixel counts.
- **What it costs.** Nothing: [standard GitHub runners are free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). If this repo becomes private, the two jobs start to use its included minutes.
- **What stays from (c).** The agent reviews the record, and a difference never fails a check. `pictures` and `base-pictures` are not required, so a fault in the comparison shows red without blocking a merge.
- **What is lost.** Chromatic kept a browsable history of builds on its own site. The CI pictures last 14 days.

The local pixelmatch harness (`tests/visual/screenshot.test.ts` +
`tests/visual/baselines/`) is a **fast advisory signal for local development
only**. Its failure is useful information; it is not the release gate.

## Rules

1. **Never delete, suppress, or blind-reseed a baseline to make a failing
   check pass.** Reseeding requires visually reviewing every changed render
   first — a prior blind reseed baked a real regression in as truth.
2. A comparison that could not run **fails or skips its job** rather than
   reporting success: with no pictures from the base branch or from the change,
   `pictures` is not green, and the agent treats the change as not compared.
   Known consequence: fork PRs, whose token cannot post comments, show this red
   job — accepted while the repo is solo-maintained.
3. Local baselines are seeded on this platform (macOS) and carry known noise
   near the 0.5% pixelmatch threshold, plus environmental drift on content
   that tracks git state (the colophon build log changes with every commit).
   Verify a diff visually once; do not loop chasing a deterministic local
   green — CI's picture comparison is the arbiter.
4. The screenshot route set is collection-driven (`tests/lib/collection-routes.ts`);
   a new published project or post is covered without a spec edit, and
   `tests/coverage-sync.test.ts` fails if enumeration drifts from disk.

## Context

Before this decision the repo had two half-gates: local pixelmatch baselines
(35 of 117 checks failing, stale since a portrait refresh) and Chromatic
running with `--exit-zero-on-changes` (never blocking). A PR touching a
covered page could merge with no visual approval of any kind.

The 2026-07-10 reseed that accompanied this ADR reviewed all 60 baselines and
caught a real bug before accepting them: the global reduced-motion override
zeroed animation-duration but not animation-delay, leaving stagger-revealed
ledger rows invisible to reduced-motion visitors during the delay window (and
making screenshots nondeterministic). Fixed in `src/styles/global.css`.
