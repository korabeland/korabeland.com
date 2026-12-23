# korabeland.com

Korab Eland's personal site — a small, fast "console" that says who he is and shows the work. Live at [korabeland.com](https://korabeland.com).

Requests to `www.korabeland.com` permanently redirect to `https://korabeland.com`, preserving the path and query string. The hosting rule lives in [`vercel.json`](vercel.json).

The site's own thesis appears in a temporarily rotating home-page headline. This repo is one of those systems, a static-by-default Astro site built and maintained by an AI team supervised through firstmate, which routes work across Claude, Codex, and Gemini agents. Korab reviews each change on a Vercel preview before it lands.

---

## What's on it

The home page is the console: a hero readout, then a set of ledgers that fill in as the work does.

- **Home (`/`)** — the positioning line, a portrait whose gaze follows the cursor, and the outcome ledger of recent case studies. Below that: recent months of GitHub activity (the *shift log*), personal AI systems and experiments (the *lab*), and recent notes.
- **Work (`/work`)** — case studies. Three priority studies appear on the home ledger; the full set lives here.
- **Lab (`/lab`)** — personal AI systems and experiments, kept in a separate band so they never mix with the client work.
- **Notes (`/notes`)** — field notes and longer-form writing.
- **About (`/about`)** — the career narrative across thirteen years in marketing, CX and operations, hiring details, career experience with achievement highlights and linked recommendations, skills, education and linked certifications.
- **Ask about my work** — an optional search section on About that finds excerpts from the site's published pages and links to their sources. Search runs in the browser; it does not generate answers.
- **Colophon (`/colophon`)** — how the site was built, its git build log, and live repository counts for shipped changes, changes sent back, and model attribution.

A few routes are deliberately quiet: `/for/<slug>` renders unlisted, tailored landing pages (noindex, excluded from the sitemap); `/off-trail` is the SSR companion to the 404. Both `/off-trail` and the 404 page carry `noindex`, and `/off-trail` is excluded from the sitemap. `/og.png` generates the social-share card at build time; page sharing and image overrides follow the [BaseLayout contract](docs/design/components.md#shell--baselayout).

---

## How it's built

- **[Astro](https://astro.build)** (TypeScript, strict) — page routing. Static by default; only `/off-trail` and the dev-only previews opt into SSR.
- **[Tailwind CSS 4](https://tailwindcss.com)** — CSS-first config, design tokens in `src/styles/tokens.css`.
- **[shadcn/ui](https://ui.shadcn.com)**: a copied-in boxed layout for the verdict in the escalation calculator, with no extra runtime packages.
- **[React 19](https://react.dev)**: renders posts into pages and runs the Keystatic admin. No public page sends React to visitors.
- **[Keystatic](https://keystatic.com)** — a local-git-backed CMS for posts, projects, experience and tailored pages. Admin UI at `/keystatic` in dev.
- **[Vercel](https://vercel.com)** — hosting, preview deploys, and the edge functions behind the SSR routes.

The site is small on purpose; the build pipeline does most of the work behind the scenes. Some content isn't authored by hand but generated at build time from real activity:

- the colophon's **build log and commit counts** come from this repo's `git log`, while pull-request counts come from the public GitHub API; committed snapshots keep the page available when live data cannot be fetched,
- the home page's **shift log** comes from the GitHub contributions API,
- the hero portrait's responsive image variants and its cursor-tracking **gaze rig** are both generated pre-build.

The activity-data generators write gitignored JSON and fall back to committed seeds, so tokenless and shallow-clone builds still render. The image generators regenerate assets from committed sources.

One detail worth calling out: Korab's location, work authorization, citizenship and nationality live in a **single source of truth** (`src/lib/status.ts`). The hero readout, the about page and the site's JSON-LD all import from it, so those facts can never drift apart.

---

## Built by an AI team

The distinctive thing about this repo is *how* it's maintained. Korab works it solo, in natural language, through firstmate, a supervising agent that routes work across Claude, Codex, and Gemini agents:

- **Instructions** go to the first mate in natural language — no code editing required.
- **Review** happens on Vercel preview URLs (often from a phone) and in Chromatic's visual-diff queue.
- **Every change** ships as a pull request with a review page: preview link, screenshots at four viewports, before/after diffs, and a plain-English summary.

Quality gates run on every PR before anything merges: Biome + `tsc` + `astro check`, Vitest, Playwright visual + accessibility (axe) tests, Lighthouse, and an automated code review. Nothing lands red.

The conventions the AI team follows — directory layout, file-ownership rules, the change-trigger matrix, the merge workflow — live in [`AGENTS.md`](AGENTS.md). Start there to understand the codebase.

---

## Working in the repo

Node 24 (pinned in `.nvmrc`) and pnpm. Then:

```sh
pnpm install
pnpm dev        # local dev server
```

Common tasks:

| Command | What it does |
|---|---|
| `pnpm dev` | Local dev server (`astro dev`) |
| `pnpm build` | Production build (runs generators, then checks emitted site output and the Vercel handler) |
| `pnpm verify` | Biome + `tsc --noEmit` + `astro check` |
| `pnpm test` | Vitest (unit / logic) |
| `pnpm test:visual` | Playwright visual + E2E + axe |
| `pnpm run lighthouse` | Lighthouse CI (desktop + mobile) |
| `pnpm verify:all` | Chains verify + test + test:visual + lighthouse + smoke. CI runs it once per PR into `main`; run it locally only before a PR into another branch |

See [`AGENTS.md`](AGENTS.md) §2 for the full command reference and testing conventions. The system's original design notes are in [`docs/setup-prompts/`](docs/setup-prompts/).
