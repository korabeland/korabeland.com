# AGENTS.md — korabeland.com

Stack-specific rules for the korabeland.com codebase.

`CLAUDE.md` at the repo root is a symlink to this file. Edit only `AGENTS.md`.

---

## 1. Stack

- **Astro** (TypeScript strict mode; versions in `package.json`) — page routing, SSR via Vercel adapter
- **Tailwind CSS 4** — Vite plugin (`@tailwindcss/vite`), CSS-first config (`@import "tailwindcss"` in `src/styles/global.css`)
- **Keystatic** — local-git-backed CMS (`@keystatic/core` + `@keystatic/astro`). Collections `posts`/`projects`/`experience`/`tailored` at `src/content/*/` plus a `skills` singleton. Note the `tailored` collection stores under `src/content/for/` (route `/for/<slug>`); `experience` and `skills` are content-gated. Admin UI at `/keystatic`. Readers in `src/lib/` split pure map/sort from the reader so Vitest tests them with fixtures.
- **Vercel** — `@astrojs/vercel` adapter, `output: 'static'` (static-by-default; routes opt into SSR with `export const prerender = false` — `/off-trail`, `/api/ask-count` and the `dev/*` previews do)

**Locked decisions:** Keystatic collection path uses trailing slash (`'src/content/posts/*/'`) for index-mode `index.mdoc` resolution. TypeScript pinned to `^5` — ecosystem not yet ready for TS6.

---

## 2. Build & verify

- `pnpm dev` — local dev server
- `pnpm build` — production build (prebuild hooks: `gen-trail-register.ts` + `gen-hero-variants.ts` + `gen-eye-rig.ts` + `gen-relocation-diagrams.ts` + `gen-ai-crew-diagram.ts` + `gen-corpus-index.ts`; `gen-trail-register.ts`, `gen-hero-variants.ts`, `gen-eye-rig.ts`, `gen-relocation-diagrams.ts`, `gen-ai-crew-diagram.ts` and `gen-corpus-index.ts` also run on `predev`; postbuild: `patch-vercel-config.ts` CSP checks + `check-built-site.ts` for Ask citations, `/ask-index.json` and the sitemap + `smoke-production-build.ts` for emitted Vercel handler behavior)
- `pnpm verify` — Biome + `tsc --noEmit` + `astro check` (`.astro` frontmatter)
- `pnpm test` — Vitest (non-visual, non-E2E)
- One test file: `pnpm exec vitest run tests/<name>.test.ts` (Vitest), or `DEV_PORT=4399 pnpm exec playwright test tests/e2e/<name>.spec.ts --project=e2e` (one browser spec, needs `pnpm dev` on that port)
- `pnpm test:visual` — Playwright visual + E2E. For visual approval policy, see `docs/decisions/2026-07-10-visual-approval-policy.md`. Never delete/blind-reseed a baseline to go green. The suite honours `DEV_PORT` (default 4321) so a second worktree can run a spec on a non-colliding port: `DEV_PORT=4399 pnpm exec playwright test tests/e2e/<name>.spec.ts --project=e2e`.
- `pnpm reseed:visual` — staged baseline reseed. Regenerates every local baseline into a gitignored staging dir for review (the committed baselines are untouched); after reviewing each diff, `pnpm reseed:visual --promote` moves the approved renders in atomically by rename. Use this instead of hand-deleting baselines.
- `pnpm run lighthouse` — Lighthouse CI, desktop (`.lighthouserc.json`) + mobile (`.lighthouserc.mobile.json`) profiles. Distinct from bare `pnpm audit --prod` (pnpm's built-in dependency security audit, a blocking CI step) — the two were once both spelled `audit`; the Lighthouse script was renamed to end that collision.
- `pnpm smoke:production` — production-build smoke (`scripts/smoke-production-build.ts`): resolves the Vercel function's handler from `.vercel/output/functions/_render.func/.vc-config.json` and drives its `fetch()` with web Requests, asserting SSR semantics from the built bundle. Requires a prior `pnpm build`. Both this handler check and the static emitted-output check (`check-built-site.ts`) run inside `pnpm build` too.
- `pnpm verify:all` — chains all five. Leave it to CI, which runs the same checks once per pull request into `main` or `staging`, split into parts that run side by side: `quick` (dependency audit, dead code, `pnpm verify`, `pnpm test`), six `browser` parts and four `lighthouse` parts. The required `verify-all` check passes only when every part succeeded. A pull request into any other branch gets no CI run; its work is checked in full when it reaches its pull request into `main` or `staging`. A push to `main` or `staging` runs only the quick checks, `pnpm build` and `pnpm smoke:production` (the `post-merge` job).
- **Whole browser and Lighthouse runs belong to GitHub, once per change.** Locally, run `pnpm verify`, `pnpm test` and only the browser specs for the behaviour you changed, by name. When a page's look can change, also run its screenshot tests (`DEV_PORT=4399 pnpm exec playwright test tests/visual/screenshot.test.ts -g "screenshot: /about"`), to see the change before you push. `pnpm reseed:visual` is the one local run that renders every page, and only for a baseline reseed.
- **Every page's look is compared on GitHub, on every pull request.** CI pictures each page at 375, 768, 1280 and 1920 px, from the pull request and from its base branch, and posts one comment naming each page and width that differs, with a download of the before, after and difference pictures. Read that comment before you merge: a page or width you did not mean to change is a regression to fix. The jobs are `base-pictures` and `pictures`; neither is required, so a difference never turns `verify-all` red. A `pictures` job that failed or was skipped means nothing was compared.
- **Memory to request for a local run** (measured peak, whole process tree): a named browser spec 0.8 GB, `pnpm verify` 1.2 GB, `pnpm build` 1.0 GB, `pnpm test` 1.7 GB.
- **Pre-commit guard** — `pnpm install` switches it on for the clone and all its worktrees (the `prepare` script points git's `core.hooksPath` at `.husky`). `.husky/pre-commit` runs `scripts/check-base-freshness.sh` first, then `scripts/check-new-artifacts.sh --staged`, then `pnpm verify` and `pnpm knip`. The freshness check quietly fetches `origin/main` (bounded ~5s, fail-soft when offline) and **blocks the commit if this checkout's base has drifted more than `STALE_BASE_THRESHOLD` commits behind** (default 10) — the stale-worktree trap where a branch quietly sits many PRs behind `origin/main`. Raise the bar with `STALE_BASE_THRESHOLD=<n>`; bypass a known-good case with `STALE_BASE_OK=1 git commit …`.

**Testing conventions (established 2026-07-05):**
- Content-gated `.astro` sections (experience, skills) are render-tested via **dev-only preview routes** — `src/pages/dev/<x>-preview.astro` (`prerender=false`, returns 404 in prod) renders the component with a fixture, then Playwright e2e + axe assert against it. AstroContainer is incompatible with this Vitest/Vite pairing — don't reach for it. `robots.txt` disallows `/dev/` and the sitemap `filter` excludes it.
- Playwright emulates reduced motion globally via `use.contextOptions.reducedMotion` (not the top-level key, which this version lacks) so animation surfaces render their static end-state — deterministic screenshots, and the static-default path is the tested path.
- Keep pure logic (map/sort/parse/resolve) in `.ts` split from the Keystatic reader so Vitest covers it with fixtures; never commit placeholder content to make a section appear (it ships to prod). New sections **conditionally render** on real entries existing.

---

## 3. Generated data (do not hand-edit)

The prebuild hooks regenerate these each build, and the generated files are
gitignored. Trail-register has committed seed fallbacks for
shallow-clone or tokenless builds. The corpus has no seed fallback, so a failed
generation fails the build instead of shipping a stale index.

- `src/content/trail-register/commits.json` — from `git log` by `scripts/gen-trail-register.ts` (seed: `commits.seed.json`)
- `src/content/trail-register/stats.json` — from GitHub pull requests and `git log` by `scripts/gen-trail-register.ts` (seed: `stats.seed.json`)
- `src/content/ask-index/corpus.json` — from published site content by `scripts/gen-corpus-index.ts` (no seed; generation failure stops the build)
- `public/lab/relocation-playbook/diagrams/*.gen.*` — responsive day/night variants from committed artwork by `scripts/gen-relocation-diagrams.ts` (no seed; generated files are gitignored)

---

## 4. Parallel-safe directories

Subagents may create, edit, and delete files freely inside these directories, provided they respect the single-owner-per-subfolder convention:

- `src/components/<new-component>/` — one subfolder per component. An agent owns the whole subfolder (component file, styles, tests, stories).
- `src/content/` — MDX/Markdown content and collection entries.
- `tests/` — Vitest unit tests, Playwright specs, visual regression baselines, fixtures.
- `docs/` — ADRs and public-safe internal notes. Design plans live in the private personal-brand repository, not here.

Two agents writing into the same subfolder concurrently will produce merge conflicts. Route concurrent work to distinct subfolders or serialize the tasks.

---

## 5. Memory scope

Memory captured from a `korabeland.com/` session should describe stack quirks (Astro, Keystatic, Tailwind, Vercel adapter, React islands) and component decisions.

---

## 5a. Status facts (single source of truth)

Korab's location and work authorization live in **one file: `src/lib/status.ts`**. The about-page closing base line and the JSON-LD Person node import from it, so they cannot drift.

- **Never** hand-edit those facts in `src/pages/index.astro`, `src/pages/about.astro`, or the JSON-LD — change `src/lib/status.ts` and everything updates.
- `public/llms.txt` is hand-written markdown (it can't import the module). `tests/status-sync.test.ts` fails CI if it stops matching `STATUS`, so update `llms.txt` whenever you change a fact.

---

## 6. Merge workflow

- **Website work starts from `main` and goes into `main`.**

Before `gh pr create`, run the `codex-review-loop` skill. A PreToolUse hook (`.claude/skills/codex-review-loop/scripts/pr-gate.sh`) blocks `gh pr create` until the loop has run against the current commit.

Korab works this repo solo. `main`'s branch protection has no required-approving-review count — that model assumes a second human distinct from the PR author, which doesn't exist here, and previously forced an admin bypass on every single merge. `verify-all` is the only required status check on `main`.

- Fix genuine bugs and regressions before a pull request merges. That is non-negotiable.
- Pull requests are squash-merged, so each lands on `main` as one clean conventional commit.
- **After pushing, watch CI without polling.** Run `gh pr checks --watch` as a background task — it blocks until every check settles, then exits, so you never sleep-then-poll in a loop (`sleep N; gh pr checks` retries are the anti-pattern). GitHub's own auto-merge setting is off for this repo (2026-07-13 decision).
- Squash caveat: a squash merge writes a new commit with no ancestry link to the branch's commits, so git can't detect the branch as merged. `git branch --no-merged main` over-reports (lists already-merged branches as open) and `git branch -d` refuses them. Confirm real merge status with `gh pr list --state all --head <branch>`, then delete with `-D`. Never treat `--no-merged` output as proof a branch is unfinished.
- Remote branches auto-delete on merge (`deleteBranchOnMerge: true`), so `origin` stays clean without manual pruning. This is server-side and worktree-safe (unlike `gh pr merge --delete-branch`, whose local cleanup breaks in worktrees). Local branches are unaffected and still accumulate — prune them separately, skipping any branch checked out in a worktree.

---

## 7. Change-trigger matrix

When a change matches a trigger below, the "required work" column is not optional — the enforcement column is what catches you if you skip it. **The no-test-weakening rule is absolute:** fix the failure, never disable, loosen, or delete the check that caught it (that includes deleting a visual baseline to go green).

| Change trigger | Required work | Enforcement |
| --- | --- | --- |
| `package.json` or `pnpm-lock.yaml` | Run `pnpm audit --prod --audit-level=high`; update compatible integrations together (versions in `package.json`); after an upgrade, the pull request's `verify-all` check is the full suite, not a local run | Blocking CI step "Dependency security audit" |
| New entry in `src/content/projects/` or `src/content/posts/` | Route/SEO/axe/visual coverage derives automatically from the collections — verify enumeration picked it up; a hero-bearing post must appear in **both** Lighthouse configs | `tests/coverage-sync.test.ts` (enumeration parity + Lighthouse containment) |
| A Work, Lab or Notes article's own words, figures or story component change in substance | Set `lastModified` in its Keystatic entry to the day of the change; it becomes the sitemap's `lastmod` (notes are hidden, so they have no sitemap entry). Leave it alone for shared styling, labels and maintenance, and leave it out when the date is unknown | Code-review criterion; `tests/sitemap-lastmod.test.ts` checks that a recorded date is read |
| New or replaced image asset | Responsive delivery via its generator (`scripts/gen-hero-variants.ts` for collection heroes; `scripts/gen-relocation-diagrams.ts` for Relocation Playbook artwork); explicit dimensions; alt text; ≤200 KB delivered variant (`docs/decisions/2026-07-10-image-delivery-budget.md`); never use astro:assets/`<Image>` for `public/` assets because the Vercel imageService ignores width/format requests | `tests/e2e/hero-delivery.spec.ts` network asserts + CI Lighthouse LCP/CLS |
| Shared markup/state appearing in a second surface | Reuse the existing owner — component catalogue in `docs/design/components.md` (`ProjectLedger`, `Portrait`, `StatusChip`, `src/lib/status.ts`, `src/lib/shift.ts`) — or extract one; an unavoidable duplicate gets a parity test (`tests/shift-parity.test.ts` is the template) | Code-review criterion + existing sync/parity tests |
| Runtime or onboarding doc (`.nvmrc`, `.tool-versions`, `engines`, README) | `.nvmrc` is canonical; update mirrors in the same commit | `tests/runtime-sync.test.ts` |
| An open source tool joins the site, or a page says we use one | Read its name, original builder and licence at its own repository. A tool readers see, or one that runs or checks the work, gets a row in the colophon's tools list. A tool a page says we use gets its repository link and builder beside the first mention. If its licence asks for a notice, add it to `public/third-party-notices.txt`. Never call a closed product open source | Code-review criterion |
| Visual output changes | Follow the approval policy: CI's picture comparison is a **non-blocking visual record reviewed by the AI agent** (ADR amendment d). On any change that can alter a rendered page, read the pull request's "Page pictures" comment, look at the pictures of each page and width it names, and flag only genuine regressions; local baselines reseed only after visual review of every diff — use `pnpm reseed:visual` → review → `--promote`, never hand-delete | `verify-all` is the only required check on `main`; the `pictures` job publishes the record but does not gate; `docs/decisions/2026-07-10-visual-approval-policy.md` |

Commands referenced above are defined once in §2; single-source contracts in §5a.
