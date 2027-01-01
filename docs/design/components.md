# Component Reference — korabeland.com

System: **Working Systems** (adopted 2026-12-22). This file documents the
component layer — the reusable Astro components and global CSS primitives that
render the design. It is the missing middle between the two existing sources of
truth:

| Layer | Source of truth | This file's relationship |
|---|---|---|
| Design decisions (colour, type, motion, a11y) | `DESIGN.md` §1–11 (repo root) | Cites it; never contradicts it |
| Machine tokens | `src/styles/tokens.css` | Names the tokens components read |
| **Components** (variants, props, states, a11y) | **this file** | The catalogue |

Change design decisions in `../../DESIGN.md` (the repo-root spec) first, then
regenerate `tokens.css`, then update the affected component and this doc. This
doc is descriptive: it records what the components in `src/components/` actually
do as of 2026-07-11. If code and doc disagree, the code is right and this file is
stale — fix it.

---

## How to read this

The system has two layers:

1. **Global CSS primitives** — utility classes in `src/styles/global.css`
   (`.btn`, `.t-mono`, `.prose`, …). No import; available everywhere.
   Use these before reaching for a component.
2. **Astro components** — `src/components/*`. Some are genuine reusables
   (`StatusChip`, `ProjectLedger`); most are single-owner page sections promoted
   out of duplicated markup (`CaseStudy`, `ReadingRoom`, `ExperienceLedger`).
   Both are documented — a "section" component is still a contract.

Every component is server-rendered and ships **zero client JS by default**.
Four components are deliberate exceptions. `OutcomeMetrics` and `ShiftToggle`
enhance only when JS + capability + motion permit. [`ProjectTree`](#projecttree)
and [`WorkingModel`](#workingsystems) draw with script, so without it a plain list
takes the drawing's place; with reduced motion each step is drawn finished. The
still pictures on tailored pages need no script. Two [Explorable](#explorable) figures
(`PairingMatrix`, `CutoffDial`) follow the same rule: the server render is the
complete no-script figure, and a small script reveals native form controls. See [Cross-cutting conventions](#cross-cutting-conventions).

---

## Foundations (quick reference)

Full detail in `src/styles/tokens.css` and `DESIGN.md`. The essentials a
component author needs:

**Colour roles** (`DESIGN.md` §2). Two shifts, one token set; `[data-time="day"]`
re-pins the hues.

| Token | Role | Night | Day |
|---|---|---|---|
| `--paper` / `--paper-2` | ground / raised panel | #000000 / #141416 | #ffffff / #f5f5f7 |
| `--ink` / `--ink-soft` / `--ink-mute` | text / secondary / recessive | light greys | dark greys |
| `--rule` | 1px hairlines | #2e2e33 | #dcdce0 |
| `--signal` | **the** accent, as a fill, dot or underline | #ffd21f | #ffc400 |
| `--signal-edge` | meaningful borders and strokes | #ffd21f | #111111 |
| `--on-signal` | text on an accent fill | #111111 | #111111 |
| `--moss` | semantic "shipped / positive" **only** | #5fd08a | #1a7f45 |

Two hard rules, both WCAG AA: the accent never colours text, and yellow never
carries meaning on white without a `--signal-edge` outline.

**Spacing** — 4px base, Tailwind-aligned: `--s-1` 4px → `--s-10` 128px.
**Widths** — three container measures, nothing else (`DESIGN.md` §4): `--w-prose`
680px (reading), `--w-shell` 960px (index shells), `--w-page` 1280px (outer
chrome, case-study title). Mobile stacking breakpoint: 680px, literal in every
`@media` (custom properties can't reach media queries). Four other widths do
their own jobs: `FactStrip` narrows its label column at 680px, notes, About and the
colophon keep their text on the page's left edge below 1024px and centre it above,
About's label columns appear at 1200px, inside `--w-page`, and the colophon's wide
diagram replaces the tall one at 1280px.
**Radii** — sharp by default: `--r-0` 0 (cards/buttons), `--r-1` 2px, `--r-2` 4px,
`--r-pill` 9999px (dots only).
**Type** — Atkinson Hyperlegible Next for everything but code (`--font-code`,
system monospace). Sentence case, nothing below 12px, `tabular-nums` for figures.
Case studies, lab write-ups, their figures and the colophon use only the
"Write-up sizes" table in [`DESIGN.md` §3](../../DESIGN.md#3-typography).
**Focus** — `--focus-ring` = `0 0 0 2px var(--paper), 0 0 0 4px var(--signal)`
at night and `var(--ink)` by day, applied globally to `:focus-visible`. Forced colors (Windows high contrast) drops
shadows, so one rule in `global.css` swaps in a `CanvasText` outline there; components
add no forced-colors focus styles of their own.
**Motion** — see the site-wide contract in [`DESIGN.md` §9](../../DESIGN.md#9-motion-budget-eight-moments-plus-the-toggle) (eight existing moments, 150 to 200ms hover/focus transitions, and the approved `expressive-micro` rule allowing 200 to 350ms eased transitions on new data bars and scroll-in panels).
The global reduced-motion guard lives in `global.css`.

---

## Global CSS primitives

Utility classes from `src/styles/global.css`. No import; use directly in markup.

### Typography helpers

| Class | Renders | Use for |
|---|---|---|
| `.t-mono` | Body face 13px, `tabular-nums`, `--ink-soft` (no longer monospace; the class name stayed) | Meta, data, status text |
| `.t-label` | Body face 13px/700 | Section headings (`Experience`, `Outcome`) and figure labels |
| `.t-display` | Display 800, tight tracking | Big headings (paired with clamp size) |
| `.t-serif` / `.italic-serif` | Display 400 (roman / italic) | Quotes, rare emphasis |
| `.t-title` | Display 800 at up to 80px, following the window, `--ink`, capped at 12em | The one `<h1>` on the notes list, About, colophon and the not-found page |
| `.prose *` | Full article type scale (h2/p/ul/a/code) | Long-form bodies |
| `.reading` | Larger article text: 20px (18px on phones), `--ink` body, numbered lists, quotes, figures | With `.prose` on note bodies and the colophon body; alone on the About introduction |
| `.ink-links` | On a container: every link inside is ink with a `--signal` underline | Links outside `.prose`: About's "How I operate", the colophon introduction, certifications and Ask |

### Objects

| Class | What it is | States / notes |
|---|---|---|
| `.btn` | Inline button, 1px `--ink` border | `:hover`/`:focus-visible` inverts (ink fill, paper text) |
| `.btn.ghost` | Recessive button, `--rule` border, `--ink-soft` text | `:hover`/`:focus-visible` promotes border/text to `--ink` |
| `.sr-only` | Visually hidden, announced to AT | The one site-wide definition — never redeclare per component |
| `.fig` | Diagonal-hatch figure placeholder | Content stand-in |
| `.pullquote` | Display italic 24px, `--signal-edge` left border | In-article pull quote |
| `.fn` | Superscript `--ink` footnote anchor | Inline reference marker |
| `.rule-soft` | 1px `--rule` horizontal divider | Section breaks |

---

## Components

Ordered most-reusable first. Import paths are relative to `src/`.

### StatusChip

`components/StatusChip/StatusChip.astro` — the single status / availability
primitive. Consolidated three drifted inline copies (hero dot, about dot, ledger
chip). Consumers: `index.astro`, `about.astro`,
`ProjectLedger`, `ExperienceLedger`.

**Use when** you need to show a status word whose colour carries meaning. The
colour is locked to semantics, not chosen per-site.

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `status` | `"in-flight" \| "current" \| "shipped"` | — (required) | Drives tone + default label |
| `variant` | `"chip" \| "pulse"` | `"chip"` | Bordered pill vs breathing dot + text |
| `label` | `string` | canonical word per status; shown with a capital first letter | Override copy (availability lines need this) |
| `wrapLabel` | `boolean` | `false` | Lets long labels wrap in narrow layouts |
| `class` | `string` | — | Extra classes, merged via `class:list` |

**Variants**

| Variant | Visual | Use when |
|---|---|---|
| `chip` | Bordered pill; `shipped` has green text and border, the accent tones have ink text and an accent edge | Ledger rows, inline status |
| `pulse` | 7px breathing dot + inline text | Availability lines ("open to roles") |

**Tone map** (locked, not configurable): `in-flight` / `current`
→ `--signal`; `shipped` → `--moss`. Green means shipped, full stop.

**Default labels** (`DEFAULT_LABEL`, capitalised once at render):

| Status key | Label |
|---|---|
| `in-flight` | In flight |
| `current` | Current |
| `shipped` | Shipped |

**States**

| State | Behaviour |
|---|---|
| Default | Static chip, or a dot on a 3.2s `statuschip-breathe` box-shadow pulse |
| Reduced motion | Global guard zeroes the breathe animation; dot sits still |

**Accessibility** — the dot is `aria-hidden`; meaning lives in the adjacent text,
never colour alone. Contrast holds in both shifts.

**Do / Don't**

| ✅ Do | ❌ Don't |
|---|---|
| Let `status` pick the tone | Recolour a chip to fake a new state |
| Override `label` for availability copy | Use `shipped`/moss for anything not shipped |
| Use `pulse` for the one availability signal | Sprinkle pulses — motion budget moment #2 |

```astro
<StatusChip status="shipped" />
<StatusChip status="current" variant="pulse" label="Open to roles" />
```

---

### ShiftToggle

`components/ShiftToggle/ShiftToggle.astro` — the night/day shift control (R7). A
drawing with no words: a plank tips and the ball rolls from the sun to the moon.
**Lives in the chrome** (`BaseLayout` header), so it is present on every route;
you never place it yourself.

**Props** — none.

**Behaviour** — plank, ball and sun/moon are driven purely by
`:root[data-time]` in CSS, set by the pre-paint head script in `BaseLayout`
*before* any stylesheet applies. So the drawing renders in its correct position at
first paint with no flash, independent of this component's own script.

**States**

| State | Behaviour |
|---|---|
| No-JS | Server-renders `hidden`; a no-JS visitor never sees a dead control |
| JS ready | Script reveals the button, syncs `aria-pressed` / `title` to `data-time` |
| Click | Flips `data-time`, persists to `localStorage` (explicit choice), updates `theme-color` |
| Focus | `:focus-visible` shows `--focus-ring` |
| Reduced motion | Transitions removed; the drawing changes in one step |

**Accessibility** — `aria-label` stays the stable name ("Day shift"); state rides
`aria-pressed`. `title` names the action (icon-only control needs the hint).
Storage/attribute contract is locked across units — see `src/lib/shift.ts` and
`tests/shift-parity.test.ts`.

**Do / Don't**

| ✅ Do | ❌ Don't |
|---|---|
| Rely on `BaseLayout` to place it | Drop a second toggle on a page |
| Change shift logic in `src/lib/shift.ts` | Fork the resolution rules — parity test enforces lockstep |

---

### ContactDisclosure

`components/ContactDisclosure/ContactDisclosure.astro`: the accent-filled
"Get in touch" button and the contact details it opens, a native `<details>`
around `ContactLinks`. It has two consumers, and only one shows at a time.

| Consumer | Shows |
|---|---|
| `BaseLayout` header | Above 680 px, on every page. The panel lines up with the button's right edge |
| `index.astro`, under the social icons | At 680 px and below. The button is 44 px tall and the panel lines up with its left edge |

**Props**: none.

**Behaviour**: Escape closes the panel and returns focus to the button. A press
outside it, or focus moving out of it, also closes it. Without JavaScript the
button still opens and closes the panel.

**Don't** add it to a page without hiding it above 680 px: the header already
shows one there.

---

### ContactLinks

`components/ContactLinks/ContactLinks.astro`: the shared contact pattern.
It renders the email address with the LinkedIn profile beside it. Six consumers:

| Consumer | Usage |
|---|---|
| `BaseLayout` header | `emailLabel="Email" compact`, inline in the footer bar |
| `ContactDisclosure` panel | `stacked`, inside the contact details popover |
| `CaseStudy/index.astro` | default props, at the end of a case study |
| `index.astro` | default props, under the social icons |
| `for/[slug].astro` | default props, under "Get in touch" |
| `about.astro` | two usages: `class="about-contact-inline"` and default props |

**Props**

| Prop | Type | Default | Purpose |
|---|---|---|---|
| `emailLabel` | `string` | `hello@korabeland.com` | Text shown for the mailto link |
| `linkedinLabel` | `string` | `LinkedIn` | Text shown for the LinkedIn link |
| `stacked` | `boolean` | `false` | Stack items vertically instead of inline |
| `compact` | `boolean` | `false` | Runs inline with the parent's text and takes its styles |
| `class` | `string` | — | Additional CSS class on the container |

**Responsive**: At 680 px and below, links grow to a 44 px touch
target with `inline-flex` alignment. The separator dot hides in this
breakpoint when not `compact`. A border on `.contact-link--row` would sit at
the foot of the 44 px box away from the words, so the mobile breakpoint uses
`text-decoration: underline` instead.

---

### SectionHead

`components/SectionHead.astro` — the section-head grammar (`DESIGN.md` §4): a
`<h2>` (`t-label` by default) over a 1px `--ink` underline, with an optional more-link
on the right. Consumers: `index.astro` (recent notes, close),
`ProjectLedger`, `ExperienceLedger`, `CaseStudy`
(outcome / field log / reflection), `about.astro` (hiring details, how I
operate), `SkillsSection`, `AskSection`. Previously re-implemented near-verbatim
at each of those sites.

**Use when** opening any content section with the underlined heading.
Don't hand-roll the pattern again; a different heading treatment is a different
pattern, not a variant of this one.

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | — (required) | Heading id — target for the owning section's `aria-labelledby` |
| `text` | `string` | — (required) | Heading copy |
| `size` | `"label" \| "section"` | `"label"` | `"label"` is the small `t-label` heading. `"section"` sets it as large as a write-up's own headings, for Outcome and Reflection |
| `more` | `{ href, label, rel? }` | — | Optional more-link, right-aligned (`All notes →`) |
| `hidden` | `boolean` | `false` | Keeps the heading for screen readers only; the line stays. For a heading that would repeat the page title |

**Spacing contract** — the component ships margin `0`. Callers tune it via an
inherited custom property set on any ancestor (scoped styles can't reach a child
component's root): `--section-head-margin` (e.g. `0 0 var(--s-5)`).

---

### ProjectLedger

`components/ProjectLedger/index.astro` — the outcome-ledger list (`title ·
body-size outcome with a bold headline metric · optional status chip`).
One component serving the homepage bands, `/work` and the selected work on
`/for/[slug]`. `/lab` has its own topic sections. Leading numeric tokens are split via `format-outcome.ts` so
rows with a headline number highlight it while nonnumeric
outcomes render unhighlighted. Route-agnostic: the caller supplies `href`.

**Use when** rendering a scannable list of case studies or projects with an
outcome datum. Provide a status only when that surface needs a chip, as the home
lab band does; work items omit it.

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | Array of rows | — (required) | Rows (see shape below) |
| `headingText` | `string` | — (required) | Section heading (`.t-label`) |
| `headingId` | `string` | `"ledger-heading"` | Shared by heading + `aria-labelledby` |
| `hideHeading` | `boolean` | `false` | `/work` only: passes `hidden` to [SectionHead](#sectionhead) |
| `moreLink` | `{ href, label }` | — | Home-only "All case studies →" link |
| `emptyMessage` | `string` | — (required) | Empty-state copy; differs per surface, kept verbatim |
| `stagger` | `boolean` | `false` | Home-only per-row stagger-in reveal |
| `tiles` | `boolean` | `false` | `/for/[slug]`: panels, each with its project's [machine](#workingsystems) as a still picture |
| `underlineNames` | `boolean` | `false` | `/work`: accent underline on each name, so rows read as links |

**Panels** — a row finds its machine by matching `href` against `PROJECTS` in
`WorkingSystems/scenes.ts`, so adding a machine there adds its picture here and
its moving model to the project's own page. A
project with none takes a full-width panel of words; CX Strategy is the one
today. The whole panel is the link and shows the focus ring. The picture follows
the link in the page, so a screen reader hears the project's name first. It is
drawn above the name, and below the outcome on phones.

**OutcomeLine** (`ProjectLedger/OutcomeLine.astro`) is the outcome with its
headline number in bold. [CaseStudy](#casestudy) uses it for the result under its intro.

Each row has `slug`, `title`, `outcome`, and `href`, plus optional `status`
(`"shipped"` or `"in-flight"`) and `statusLabel` fields. `status` sets the
chip tone; `statusLabel` can provide a surface-specific display label. No chip
renders when `status` is omitted. The caller derives `href` via
`projectHref` (category-aware `/work/<slug>` or `/lab/<slug>`) so this component
stays route-agnostic.

**States** — populated list vs `emptyMessage`; rows have a `:hover` `--paper-2`
wash (gated `@media (hover: hover)`). With `stagger`, rows animate in via the
`reveal` keyframe, `animation-delay: calc(var(--row) * 60ms)` (motion budget
moment #1). Gated by a `data-stagger` attribute, not a class, so `/work` rows
(no `--row` set) never inherit a broken `calc()`.

**Accessibility** — `<section aria-labelledby>`, semantic `<ol>`; each row is one
`<a>`. Reduced-motion guard zeroes the stagger (delay included).

**Do / Don't**

| ✅ Do | ❌ Don't |
|---|---|
| Derive `href` with `projectHref` | Hardcode `/work/…` — breaks side-project links |
| Reserve `stagger` for the homepage | Stagger `/work`'s index (no `--row`) |

---

### ExperienceLedger

`components/ExperienceLedger/ExperienceLedger.astro` — the About-page experience
section: reverse-chron roles, a bullet's main result in bold inside its
sentence, a `current` chip on the active role, and a testimonial only when one
exists (AE1). Consumers:
`about.astro`, `for/[slug].astro`, `dev/experience-preview.astro`.

**Props** — `roles: ExperienceSummary[]` (from `src/lib/experience.ts`). Reader
sorts; the component renders. Publication constraints and approved exceptions
live in the [disclosure rules](../plans/2026-07-03-console-mvp.md#disclosure-rules-hard-constraints--audit-before-every-commit-touching-content).

**Structure** — `<ol>` of roles; each row = id line (role + company + optional location),
`StatusChip status="current"` when active, period, then `.experience-body`: a
bullet list with round markers, and an optional testimonial
`<figure>` with attribution linked when `testimonial.sourceUrl` is set. The id line
and the body stack by default and sit side by side on wide About
(see [label columns](#about-label-columns)).

**Highlights** — an achievement's `metric` holds the exact words of its `text` to
show in bold. `mapExperienceEntry` throws when they are not in the sentence, so an
edit to one cannot drop the bold unnoticed.

**Accessibility** — `<section aria-labelledby="experience-heading">`; semantic
`<ol>` / `<figure>` / `<blockquote>`. The marker is a CSS `::before` (decorative).

**Do / Don't** — render `StatusChip` for `current`, not a bespoke badge; apply the
disclosure rules linked above. Empty `roles` renders an empty `<ol>` — gate at
the page when no roles exist.

---

### SkillsSection

`components/SkillsSection/SkillsSection.astro` — skills, education + certifications
on the about page. Categorised term lists (`<dl>`, separated by commas),
education with institution/year, and certifications with issuer/year. All three
share one row grammar: name in bold, detail beside it, hairline between rows.
Consumers: `about.astro`, `for/[slug].astro`, `dev/skills-preview.astro`.

**Props** — `data: SkillsData` (from `src/lib/skills.ts`).

**States** — categories, optional education and certifications each render only when non-empty;
whole section is gated by `readSkills()` at the page. Cert names link when
`cert.url` is set.

**Accessibility** — `<section aria-labelledby="skills-heading">`; semantic `<dl>`
for categories, separately labelled `<ul>` lists for education and certifications.

---

### AskSection

`components/AskPanel/AskSection.astro` (behaviour in `controller.ts`, search in
`src/lib/ask/`) — "ask about my work", an inline search section on the About page
only. The placement, visual contract, interactions, accessibility and states
are documented in the [PR 2 decision](../decisions/2026-10-14-ask-search-and-daily-counters.md).

---

### About label columns

On screens 1200px and wider, About sets each section in two columns: a label on
the left, the detail on the right. `about.astro` does this with two inherited
custom properties, `--label-columns` (a `grid-template-columns` value) and
`--label-gap`. `ExperienceLedger`, `SkillsSection` and `AskSection` read them with
a stacked fallback, so the same components stay in one column on narrower screens
and on `for/[slug]`, which sets neither property.

---

### CaseStudy

`components/CaseStudy/index.astro` — the case-study page layout: a large title
and intro at the page's left edge, then the project's
[working model](#workingsystems) where it has one, then one centred `--w-prose`
column for everything else.
Composes three sub-components below. Consumers: `work/[slug].astro`,
`lab/[slug].astro`. Body content arrives via `<slot>` and the model via
`<slot name="model">`, which runs as wide as the page. Work pages show a fact
strip; Lab pages omit it. Before the story the result shows once: as the line
under the intro when `result` is set, otherwise as a strip of the first two
outcome metrics. The full outcome remains after the story.

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — | Page title (`.t-display`) |
| `subtitle` | `string` | — | Standfirst |
| `status` | `string` | — | Optional chip; `"shipped"` → moss, anything else → accent edge |
| `facts` | `Fact[]` | `[]` | Feeds `FactStrip` when non-empty |
| `heroImage` / `heroImageAlt` | `string` | `""` | Keystatic filename → `public/work/` variants via `hero-picture.ts` |
| `fieldLog` | `LogEntry[]` | `[]` | Feeds `FieldLog` (renders section only if non-empty) |
| `outcomeMetrics` | `Metric[]` | `[]` | Feeds `OutcomeMetrics` after the story and, without a `result`, the short strip before it |
| `reflection` | `string` | — | Reflection paragraph |
| `nextProject` | `{ href, title }` | — | Next-in-category link (must stay in-category) |
| `backHref` / `backLabel` | `string` | `/work` / `← All case studies` | Return link |
| `nextLabel` | `string` | `"Next case study"` | Words above the `nextProject` link |
| `seriesLabel` | `string` | — | One line above the title, for a name two case studies share |
| `result` | `string` | — | The project's `outcome`. It shows under the intro at every width and replaces the short results strip. On phones the next link also gains an arrow, and the page ends with the contact links. Lab pages omit it |

**Motion** — a fixed reading-progress meter (motion budget moment #3), CSS
scroll-driven via `@supports (animation-timeline: scroll())`; a static bar is the
fallback. Reduced motion freezes it (acceptable degraded state).

**Accessibility** — each block is a `<section aria-labelledby>`; the progress
track is `aria-hidden`. Prose targets generic `<p>/<h2>/<ul>/<blockquote>`.

**Text sizes** — only those in `DESIGN.md`'s "Write-up sizes" table. The layout
sets two custom properties for the story: `--prose-size` for its text and
`--prose-code-size` for code inside that text. Both step down inside a `<figure>`.
A block with smaller text of its own, such as a table, sets `--prose-code-size`
beside its font size.

**Sub-components** (not used standalone):

- **FactStrip** (`CaseStudy/FactStrip.astro`) — one hairline row per fact,
  `facts: { label, value }[]`: Role, Team and Span. The `.t-label` label
  sits beside a body-text value at every width.
- **OutcomeMetrics** (`CaseStudy/OutcomeMetrics.astro`) — bordered rows,
  `metrics: { value, label, provenance }[]`. **JS enhancement:** clean numeric
  values count up from zero on scroll into view (motion budget moment #5), via
  `IntersectionObserver`; self-disables under reduced motion and settles the real
  value if the tab is hidden. Each row is a native `<details>/<summary>`
  disclosure answering "measured how?" (R2/AE4) — no JS needed for the
  disclosure. `.sr-only` span names the toggle without clobbering the summary's
  computed name.
- **FieldLog** (`CaseStudy/FieldLog.astro`) — chronological build entries,
  `entries: { week, title, body }[]`. Week column (`--ink`) + display
  title + prose body; collapses to one column under 680px.

**Do / Don't** — keep `nextProject` in-category (work↔work, lab↔lab); work
pages omit `status`, while lab pages may show it. Pass `status="shipped"` only
when truly shipped. The optional lab status chip renders via `StatusChip`
(`label` passes the raw status text verbatim; `shipped` → moss, anything else →
signal).

---

### ReadingRoom

`components/ReadingRoom/index.astro` — a note in one `--w-prose` column with one left
edge: a back link, the title, the intro, a line of facts, the hero and the body. Consumer: `notes/[slug].astro`. Body via `<slot>`, styled by `.prose.reading`.

**Props** — `title`, `date` and `readTime` (required), plus `subtitle`,
`heroImage` / `heroImageAlt`, `heroVideo` / `heroVideoDescription`.

**Title** — `.t-display` at 40px, 32px on phones: the `display` size in `DESIGN.md`,
not the page-width `.t-title`. The writing has to start soon.

**Facts** — one quiet line: the date and the reading time.

**Hero** — a picture, or a click-to-play video that uses the picture as its
poster. The video plays once and holds on its last frame.

**Accessibility** — `<article>` wrapper; the video is named by the picture's alt
text and described by its visible description.

---

### ProjectTree

`components/ProjectTree/TreeOpening.astro`: the home page opening. It holds the
headline, the default slot for the intro, and one tree that changes shape for
each project. Consumer: `index.astro`.

**Parts**: `scenes.ts` (captions and shapes, checked by
`tests/project-tree.test.ts`), `geometry.ts` (curves), `tree.ts` (grows, bends
and settles the tree; d3-force keeps the leaves apart), `paint.ts` (how each part
looks, in the current palette) and `open.ts` (joins the tree to the
[player](#workingsystems)). `open.ts` loads after the page does, as one file.

**Share picture**: `picture.ts` writes the finished tree (AI Chatbot's "After")
as SVG at build time, with the same shapes, leaf forces and painting as the page
and the [still pictures](#workingsystems)' SVG pen,
and `pages/og.png.ts` sets it beside the name. It draws limbs and leaves only,
which is all that shape has.

**Shapes**: a shape is limbs in numbered slots, leaves, and extras such as the
ground or the cutoff line, all in a 700 by 720 box. A limb bends into the one that
has its slot in the next shape. A computer's tree has 300 leaves and a phone's
150, so a shape is a function of the number of leaves.

**Contract**: plays once and stops; starts finished with reduced motion; a plain
project list replaces the drawing without JavaScript. The canvas carries
`data-settled` once the tree stands finished, which is what a test waits for.
Solid, empty and yellow leaves differ in length and width as well as colour, and
yellow marks only the one group that matters. Leaves are illustrations; the only real
figures are in the captions. Every step has its own text alternative, `alt`,
saying what its finished drawing shows.

**High contrast**: the canvas opts out of forced colours and keeps its own
`--paper` ground, so the drawing looks the same. The dots that mark the chosen
project and step are filled with `Highlight`.

### WorkingSystems

`components/WorkingSystems/`: one small machine per project, and the player that
steps through any project drawing.

**Player**: `player.ts` exports `start(root, projects, draw, chosen?)`. It runs the
controls inside `root` and the single play-through, and asks `draw` for a
`Drawing`: `show(step, still)`, `stop()`, `run()` and `done`. `chosen` is a step
pressed before the player loaded; it shows in place of the play-through. The markup needs a
`canvas`, `[data-steps]` and `[data-say]`. With one project, leave out the picker
(`[data-pick]`), arrows (`[data-prev]`, `[data-next]`), `[data-now]`,
`[data-count]` and `[data-read]`; the replay button then says "Play again". If the
markup already holds one project's step buttons, name that project in
`data-project` on `[data-steps]`: the player then keeps them, so a visitor who
reached one with the keyboard keeps their place. Consumers: `ProjectTree` and
`WorkingModel`.

**Player styles**: both consumers import `player.css` and put `.player` on their
section. It owns the canvas ground, the button reset and focus ring, `.player-steps`
(the row of steps and the mark on the chosen one, high contrast included) and
`.player-link` (the underlined replay button and "Read about" link). Layout stays
with each component.

**Moving model**: `WorkingModel.astro` puts one project's machine on its own page,
through the `model` slot of [CaseStudy](#casestudy). Prop: `href`, the project's
page; a project with no machine draws nothing, and CX Strategy is the one today.
It plays once when it comes into view and stops, with Pause and steps, and starts
finished with reduced motion. `open.ts` joins `machine.ts` (moves a scene on the
canvas, in the current palette) to the player. It loads, with matter-js, after the
page does and only when a third of the canvas is in view, or when a visitor who
comes from below presses a step first. The canvas carries
`data-settled` once the machine stands finished, which is what a test waits for.
Every caption is also in an unseen list that keeps room for the longest one, so a
new step never moves the page; without JavaScript that list takes the place of
the machine and its controls. High contrast works as it does for the
[tree](#projecttree).

**Words**: `words.ts` holds what the tree and the machines both say: each
project's name and page, its step names, and the captions with real figures.
Captions about leaves stay in `ProjectTree/scenes.ts` and captions about balls in
`WorkingSystems/scenes.ts`.

**Machines**: `scenes.ts` (captions and geometry, on a wide stage and a compact
one; the canvas takes its shape from the scene), `sim.ts` (matter-js physics, no
DOM, checked by `tests/working-systems.test.ts`) and `draw.ts` (how a scene
looks, whatever draws it).

**Still pictures**: `MachinePicture.astro` shows one project's machine at its
last step. `still.ts` settles the scene while the site is built and writes it as
SVG through `draw.ts`, coloured by tokens, so the picture follows both shifts and
ships no script. Prop: `project`, one entry of `PROJECTS`. Its ground is
`--paper-2`, so give it a panel of that colour. High contrast mode leaves both
the picture's colours and its ground alone. Consumer: `ProjectLedger` panels.

**Projects**: AI Chatbot (a plank closes a gap), Call Tiering (gates sort balls
into tiers), Lead Scoring (ten equal bins and a cutoff), AI SMS Pilot (a gate and
pegs split one group at random, 80% to 20%) and Relocation Playbook (dominoes,
then posts that catch them). To add one, add its scenes and a `PROJECTS` entry:
name, link, steps and the steps the play-through shows. A step that carries on
from another sets `continues`, so its balls stay where they lie.

Each ball group has its own mark, so colour is never the only difference. Balls
are illustrations; the only real figures are in the captions. Every step has its
own text alternative, `alt`, saying what its finished drawing shows.

### Portrait

`components/Portrait/index.astro` — the day/night illustrated-portrait
`<picture>` pair, selected by CSS off `data-time` with a client-managed hold
while the incoming image loads (near-black field by night, off-white by day, matching the panel colour). Consumers:
`about.astro`.

**Props** — `sizes` (required, per-surface), `alt` (default "Illustrated portrait
of Korab Eland"), `gaze?` (mount the cursor-tracking gaze rig; `about.astro`
passes it).

**Notes** — serves **static** AVIF/WebP/JPEG variants from `public/portrait/`
(generated by `scripts/gen-hero-variants.ts`), *not* `astro:assets`: with
`imageService: true` the Vercel optimiser ignores requested widths for
`astro:assets` sources and shipped the portrait at full 1200w (mobile-LCP audit
caught it). Only the visible palette is fetched up front (it's the LCP image):
both palettes' source and fallback URLs start inert in `data-*` attributes,
and the client activates only the visible picture initially. `PortraitPreload`
(mounted in each page's `<head>`, same `sizes`) injects one `<link rel=preload>`
for the palette `data-time` resolved to. At page `load`, with no further delay
or Save-Data exception, the hidden palette starts fetching at low priority.
A toggle switches the page theme immediately; if the incoming portrait is
still pending, the outgoing palette and matching gaze layers stay visible
(`data-hold`) until the incoming image decodes. A failed decode retains the
usable outgoing palette; a replacement responsive candidate is decoded again
on image `load` before the hold is released. Once the other palette has decoded,
toggles swap immediately.
Without JavaScript, only a `<noscript>` night picture has active URLs and
downloads. Throws at build if variants are missing — run the generator.

**Gaze rig (v2, opt-in via `gaze`)** — a layered eye cutout mounted over the
`<picture>` pair: per eye, a painted iris/pupil **sprite** (the only moving
layer) rides in a lid **aperture** punched out of an **occluder**, over a
diffusion-inpainted sclera **underlay**, under a fixed **highlight** catchlight.
The four layers per eye per variant are cut from the pristine sources by
`scripts/gen-eye-rig.ts` into `public/portrait/rig/` (gitignored `.gen.*`,
regenerated on demand; ~78KB two-variant set). All geometry and motion live in
`src/lib/portrait-gaze.ts` (the SSOT — iris/aperture/face-zone ellipses, travel
ceiling, the fixation state machine and main-sequence motion), so markup,
generator, and behaviour never drift; a geometry hash stamped into the rig meta
fails CI when assets trail the SSOT. Double-gated (`pointer: fine` **and** not
`prefers-reduced-motion`): the layers are never fetched until the client script
passes the gate, decodes every layer for both variants, and reveals **at rest**
(any failure → dormant, static portrait stays). Touch, reduced-motion, no-JS —
and every Playwright screenshot, which runs reduced-motion — get the
static portrait described above, so the rig can't churn a visual baseline. The
composited eye's visual record is the pose grid at `/dev/gaze-v2-poses` (PROD
404); rest-parity, byte-budget, and coverage are enforced in the generator and
`tests/gen-eye-rig.test.ts`.

**Do / Don't** — pass a real per-surface `sizes`; regenerate variants via the
scripts, never hand-place files; edit rig geometry in the `portrait-gaze.ts`
SSOT and regenerate, never nudge the generated layers or meta by hand.

---

### LabTemplate

`components/LabTemplate/`: reusable starter pattern for interactive `/lab`
tools. Renders a server-side starting state with a disabled control and static
note, then enables the native range input on the client and updates the live
readout as the slider moves.

**Files**

| File | Role |
|---|---|
| `LabTemplate.astro` | Outer `<figure class="budget-demo lab-panel" data-budget-demo>` panel, caption, control, readout, and progressive-enhancement script |
| `Control.astro` | Native `<input type="range">` with bound `<label>` inside `.lab-field`; starts `disabled` until JS hydrates |
| `ReadoutRow.astro` | Polite live region (`aria-live="polite" aria-atomic="true"`) showing cost and verdict |
| `data.ts` | Example budget bounds and starting value (`min`, `max`, `step`, `cost`, `limit`) |
| `logic.ts` | Pure `budgetVerdict()` helper split out for unit testing |

**States**

| State | Behaviour |
|---|---|
| No-JS / initial SSR | Displays starting cost, verdict, disabled slider, and explanatory static note |
| JS ready | Enables slider, removes static note, updates cost and verdict on `input` |

**Accessibility:** explicit `<label for="job-cost">` binding, and `aria-live="polite"` with `aria-atomic="true"` on the readout. The panel and the range input take their look from `lab-controls.css` (see `LabToolPage`).

---

### LabToolPage

`components/LabToolPage/`: the frame and the control styles shared by the
interactive tools listed on `/lab`. Consumers: `/lab/escalation-break-even`,
`/lab/agent-fleet-day`, `/lab/will-it-fit` and `/ai-usage`.

**Files**

| File | Role |
|---|---|
| `LabToolPage.astro` | Back link, title, lead (`lead` slot) and the `.tool-prose` text sections. Props: `title`, and `wide` for a tool whose charts need the 960px shell; its text keeps the reading width. The tool inside does not repeat the title |
| `lab-controls.css` | `.lab-panel` and the controls inside it. Each tool component imports it itself, so it also applies on the dev previews, which render a tool without the page frame |

**Classes in `lab-controls.css`**

| Class | Renders | Use for |
|---|---|---|
| `.lab-panel` | Flat `--paper-2` box, no border | The one outer box of a tool. It also styles the radio, checkbox, range, select and number inputs inside it |
| `.lab-note` | 15px `--ink-soft` | Help text and static notes |
| `.lab-choices` / `.lab-choice` | Row of bold labels, each with an ink ring that fills yellow when chosen | Presets and quick picks (`button` with `aria-pressed`), filters (`label` around a checkbox) |
| `.lab-field` | Label stacked over its control | One labelled input |

Yellow marks the current choice or the slider's ball, always inside an ink ring
or a `--signal-edge` outline. In forced-colors mode the browser's own radio,
checkbox and slider take over, and each tool redraws its bars and swatches with
system colors.

---

### AiUsage

`components/AiUsage/`: the charts, tables and saved figures behind `/ai-usage`.
`docs/lab/ai-usage.md` holds the counting rules and the monthly update.

**Files**

| File | Role |
|---|---|
| `figures.json` | The saved months. The only file a monthly update edits |
| `figures.ts` | Reads that file, refuses anything but months, listed model families and whole numbers, and adds up and formats the totals |
| `TokensByMonth.astro` | Stacked bars, a switch for written tokens only, and a list of models that follows the picked month |
| `PullRequestsByMonth.astro` | One grey bar a month, with its count above it |
| `FiguresTables.astro` | The same figures as four tables, behind one closed `details` |
| `month-chart.css` | Column, bar and label layout shared by the two charts |

**States**

| State | Behaviour |
|---|---|
| No JS | All months and all tokens are shown. The switch and the month buttons stay disabled |
| JS ready | A month is picked with a click, a tap or the keyboard, and a mouse also previews it on hover. "Show all months" goes back |
| Records missing | Months with `recordsMissing` share one striped band labelled "Most records missing", and each month's button says so to a screen reader |

**Accessibility:** every month is a `button` with `aria-pressed`, named by the
words on it, so voice control can pick it. The list is a polite live region.
Forced-colors mode keeps the bars' own colours, because system colours cannot
tell seven parts apart, and redraws the stripes and gaps with system colours.
Nothing moves by itself.

---

### Lab component selection

Policy (approved 2026-12-20): native HTML controls and site tokens come first;
copy-in shadcn/ui layouts are used selectively when a boxed layout or pattern
helps, styled with these design tokens and adding no extra runtime
packages. When a new UI component is needed, shortlist public options after
checking accessibility, licence, dependencies, and design fit so the right
component is chosen deliberately.

Saved component picks for the `/lab` tools and the AI Usage Dashboard (eight
native/site patterns, one shadcn/ui boxed Alert layout):

| Lab tool | Control or visual | Approved pick | Basis |
|---|---|---|---|
| Escalation break-even calculator | Sliders | Lab template range (`template-range`) | Site pattern |
| Escalation break-even calculator | Verdict | shadcn/ui Alert (`shadcn-alert`) | Copy-in boxed layout, site tokens |
| A day in my agent fleet | Timeline and job rows | Site lanes and job rows (`site-lanes`) | Site pattern |
| A day in my agent fleet | Model filter | Site-style native checkboxes (`native-checkbox`) | Site pattern |
| Why agents loop | Scenario picker, stepper and step card | Site select, buttons and step card (`site-step`) | Site pattern |
| Why agents loop | Tripwire meter | Native meter and segmented marks (`native-meter`) | Site pattern |
| Will it fit on my device? | Device type, memory and model pickers | Native select and number input, quick-pick buttons, tabbed radio rows (`site-pickers`) | Site pattern |
| Will it fit on my device? | Memory budget bar and breakdown | Site stacked bar (`site-stack`) | Site pattern |
| AI Usage Dashboard | Month bars with a list of models | Side list, built by hand (`side-list`) | Site pattern |

---

### ShiftDiagram

`src/components/ShiftDiagram/ShiftDiagram.astro`. A diagram as committed
artwork, one rendering per shift. Props: `base` (public path; files are
`<base>-{day,night}-{680,1248}.{avif,webp}`), `alt`, `height` (of the
1248-wide artwork, for its aspect ratio), an optional `caption`, and optional
`stacked` dimensions for `-stacked` artwork shown up to 480px wide. The shift is
chosen in CSS from `html[data-time]`; no client JS. Used by
`/lab/escalation-break-even`, `/lab/agent-fleet-day` and `/lab/will-it-fit`.

The artwork is image-generated, then recoloured: a flat `--paper-2` panel, ink
lines and lettering, and yellow on one step. Give wide artwork a `stacked`
version made from the same pieces, or its labels shrink below reading size on a
phone.

---

### OffTrail

`components/OffTrail/OffTrail.astro` — the shared 404-adjacent empty state.
Consumers: `404.astro` (unknown URL) and `off-trail.astro` (known but unshipped
route via `?from=<slug>`).

**Props** — `from?: string`. Known slugs (`notes` → "field notes", `work` → "case
studies") get a subline "…: not live yet"; any unknown value falls back to
generic copy.

**Structure** — one `.t-title` line, optional subline, and a `.btn` back to `/`.
`<section aria-labelledby="off-trail-title">`.

---

### PostContent

`components/PostContent.tsx` — the one React island. Renders Keystatic's
`fields.markdoc()` AST through Markdoc's React renderer. Consumers:
`work/[slug].astro`, `lab/[slug].astro`, `notes/[slug].astro`, and both
flagship story components (one call per body segment).

**Props** — `document: { node } | Node` (Keystatic reader output). Not a visual
component; it emits plain `<p>/<h2>/<ul>` that the parent layout styles:
`CaseStudy` via `:global`, `ReadingRoom` with `.prose.reading`. Styling belongs to
the host layout, not here.

---

### Explorable

`components/Explorable/*` — the figure set for explorable case studies: figures a
reader works rather than reads. Used by `/work/call-tiering`, `/work/lead-scoring`,
and `/work/cx-strategy`.
Pure logic lives in `src/lib/explorable.ts` (Vitest: `tests/explorable.test.ts`).

**The visual rule the set establishes:** solid marks are measured, hatched or
dashed marks are illustrative. Any figure that draws a shape with no published
number behind it passes `illustrative` to `Figure`, which adds the visible
"Illustrative" chip and a note under the figure saying exactly what is drawn. The
chip is the figure's only illustrative mark, so the note carries no label.

**Shared contract** — every figure server-renders a complete, point-carrying
state (the no-script fallback); controls are native inputs (radio, range), so
keyboard operation and screen-reader semantics come from the platform; touch
targets are 44px or taller; `--signal` marks only the thing the figure is about;
motion is 150–200ms colour or width transitions, removed by the global
reduced-motion guard. No charting library: the figures are HTML and CSS.

| Component | What the reader does | Client JS |
|---|---|---|
| `Figure` | Nothing: the frame (optional label, question, body slot, illustrative and measured notes) | none |
| `PairingMatrix` | Answers two questions; the matrix marks the pairing, outlines each tier group on hover/focus, and names its bucket | reveals the radios, marks the cell |
| `ShareShift` | Switches a whole between before and after; the bar redistributes (optional one-way `scrollFlip` at mid-viewport) | none for core toggle (radios + CSS `:has()`); optional `IntersectionObserver` when `scrollFlip` is set |
| `CallVolume` | Switches between three illustrative call strategies; the total, savings delta, stacked bar, and breakdown table update | none (radios + CSS `:has()`) |
| `EvidenceFunnel` | Reads five measured stages with an attached challenge branch | none |
| `StackedShift` | Nothing: paired Before/After 100% stacked horizontal bars across tiers with companion comparison table | none |
| `SortIndex` | Nothing: nested multi-level sort hierarchy plus a worked illustrative queue table | none |
| `RatioPair` | Nothing: horizontal bars compare published rates or ratios, with optional shared scale and wide labels | none |
| `ChoiceCard` | Picks one option in a figure's switch | none (a native radio) |
| `CutoffDial` | Drags a cutoff along a ranked population; sees the band only the fine scale can cut | reveals the range input, moves the cutoff |

**Figure** — props `id`, optional `label` (names the subject, no figure number; omit where it would repeat the title), `title` (the question the figure answers),
`measured?`, `illustrative?` (`string | boolean`; presence adds the chip, and a
string also renders the note under the figure). A `<figure>` with a
`<figcaption>`. The foot renders only when there is something to say: first the
`illustrative` note as an unlabelled paragraph, then `measured` as a `<dl>` row
labelled "Measured".

**PairingMatrix** — props `id`, `rows` / `cols` (`{ question, axis, options[] }`),
`buckets` (`{ label, short, action, illustrativeRate? }[]`, strongest first; shading steps down in
that order), `cells` (bucket index per `[row][column]`), `initial?`, `caption`,
`legendLabel?`, `ratePrefix?`, `rateContext?`. No-script: the full matrix as a real `<table>` with row and
column headers plus the bucket legend, with CSS `:has()` bidirectional outer-edge group outlining on hover and real keyboard focus (`:focus-visible`, with hover always replacing focus so at most one group is outlined at a time). Enhanced: two radio groups appear and a
polite live region names the result; clicking a matrix cell or legend row leaves nothing selected or stuck. On touch, a tap outlines the group only while pressed. A ragged or
out-of-range matrix throws at build time.

**CallVolume** — props `id`, `switchLabel`, `tiers` (`{ key, label, leads, tone }[]`), `strategies` (three `{ key, label, callsEach }` entries; first is the baseline maximum), `caption`. [ChoiceCard](#explorable-figures)s switch the total call attempts, savings delta, stacked bar with hatched saved remainder, and companion table via CSS `:has()`, with zero client JS and 44px+ touch targets. Browsers without `:has()` show the baseline total and static table.

**ShareShift** — props `id`, `measure`, `switchLabel`, `segments`
(`{ key, label, focus? }[]`), `states` (the before and after
entries, each shaped like `{ label, detail, shares, values, verdict }`), and
optional `scrollFlip?` (`boolean`, default `false`). One segment per state may
be `"rest"`, which takes the remainder, so a derived figure is never printed or
invented. Works with scripts off. When `scrollFlip` is set, an
`IntersectionObserver` flips once to the second state as the figure crosses
mid-viewport (motion budget moment #8); any manual click or keyboard change
locks the reader's choice, and the enhancement self-disables under
`prefers-reduced-motion`. Browsers without `:has()` get every state's verdict
listed in place of the switch.

**ChoiceCard** — props `name`, `index`, `label`, `detail?`, `checked?`,
`describedby?`. One option in a figure's switch: a native radio in a card at
least 48px tall. The picked card shows a filled dot, a darker outline and a tint,
and its words keep their weight. The figure owns the `<fieldset>`, the grid and
what the choice changes, and reads the checked `data-i` through `:has(:global(…))`,
because a parent's scoped styles do not reach a child component. Consumers:
`ShareShift`, `CallVolume`, `AiChatbotStory`.

**SortIndex** — props `indexLabel`, `levels` (`{ level, key, rule }[]`),
`queueLabel`, `caption`, `rows` (`{ lead, tier, age, attempts, reason, focus? }[]`).
Pure HTML/CSS nested sort-key hierarchy paired with a semantic worked queue
table; stacks each row into a 4-column header plus full-width reason note at
680px and below. Zero client JS.

**RatioPair** — props `measure`, `rows` (`{ label, value, amount, focus? }[]`).
Each bar scales proportionally to the largest `amount` unless `scaleMax` sets a
shared denominator. `wideLabels` stacks long labels and values on phone widths.
Rows with `focus: true` use `--signal`.

**EvidenceFunnel** — props `steps` (exactly five `{ heading, detail, gate }`
entries), `branch` (`{ heading, items, note }`). Pure HTML/CSS; the challenge
branch sits beside the middle stages on desktop and between stages four and five
in phone reading order.

**StackedShift** — props `tiers` (`{ key, label, tone }[]`), `rows`
(`{ label, values, weights }[]`), `caption`. Paired Before/After 100% solid
measured stacked bars with a semantic comparison table below; proportional
widths normalize from `weights` while printing `values` verbatim. Zero client JS.

**CutoffDial** — props `id`, `heights` (relative bar height per step, best
first), `illustrative?` (hatches the bars), `coarseCutPercent`, `coarse`
(`{ keep, cut }` labels; keep them short for phone width), `initialKept`,
`controlLabel`, `axis`, `readout(cut, steps)`, `legend`. Every state's text is
rendered at build time; the script only indexes it. No-script: the figure at
`initialKept` with its readout, and no dead control.

**Do / Don't**

| ✅ Do | ❌ Don't |
|---|---|
| Print only published numbers; draw the rest and pass `illustrative` | Put a number on an illustrative mark |
| Choose an `initial` state that carries the point with scripts off | Start a figure in an empty or trivial state |
| Keep figure data in a `data.ts` beside the story, with a tracing test | Inline figures' numbers in the template |

---

### Flagship case study stories

`components/CallTieringStory/index.astro`,
`components/LeadScoringStory/index.astro`, and
`components/SmsPilotStory/index.astro` assemble the flagship case studies.
Consumer: `work/[slug].astro`, for the `call-tiering`, `lead-scoring`, and
`ai-sms-pilot` entries.

**Props** — `document` (the entry's Markdoc body).

**Structure** — all three stories use the shared `lib/story-segments.ts` helper
to place figures inside their own arcs. Call Tiering has six figures: a measured headline effort
shift, the illustrative intent matrix, the sort order, an illustrative total
call-volume strategy comparison, a static illustrative daily call efficiency
dashboard layout sketch, and the Before/After effort comparison with
tier application rates in the closing section. Lead Scoring has one
illustrative cutoff dial. AI SMS Pilot opens with its results, then has a vendor
comparison, randomised holdout, and an illustrative sample conversation. Two
outlined links under its results jump to the first two figures, and phones
(680px and under) leave them out. The pilot page omits its status field and
chip. Each story renders its full copy and a useful static figure before scripts
enhance the controls. The test suite checks source-backed figures, keyboard use,
phone and desktop width, both shifts, and scripts off.

---

## Shell — BaseLayout

`layouts/BaseLayout.astro` — the page shell for every route. Not a component you
compose, but the contract every page renders inside.

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | — (required) | `<title>` + `og:title` |
| `description` | `string` | site default | Meta + OG description |
| `active` | `"home" \| "notes" \| "projects" \| "work" \| "lab" \| "about" \| "colophon"` | — | Matching primary nav items get an accent dot + `aria-current="page"`; other values leave the nav unmarked |
| `ogImage` / `ogType` | `string` | `"/og.png"` / `"website"` | Default share image for every page, with a `summary_large_image` Twitter card; pages may override the image |
| `noindex` | `boolean` | — | Utility/preview routes |
| `fullBleed` | `boolean` | `false` | `<main>` edge-to-edge (home kiosk owns its containers) |
| `hideFooter` | `boolean` | `false` | Home renders its own closing strip |

**Provides** — skip link (`#main`), chrome sticky above 680 px and scrolling at
680 px and below (name · nav · `ContactDisclosure` · `ShiftToggle`), `<main class="page-main">`
(max-width 1280, or full-bleed), and the default footer. Slots: `head`, `jsonld`.
At 680 px and below the chrome hides its `ContactDisclosure`, puts the toggle
at the right page margin beside the name, and gives the nav its own row.

**The page's start** — `.page-main` sets `--page-top`, the space between the header
and the page's first line (48 px, or 24 px at 680 px and below), and uses it as its
top padding. A page adds no top padding of its own. A `fullBleed` page has no
padding from `.page-main`, so it reads `--page-top` itself (`ReadingRoom`, and
`TreeOpening` on phones).

**The shift script** — a render-blocking `is:inline` head script (first node in
`<head>`) resolves the shift before any stylesheet applies: `?shift=` query →
`localStorage` (explicit) → `sessionStorage` (session default) → clock
(`07:00–18:00` = day). Any failure falls back to night. It mirrors
`src/lib/shift.ts` `resolveShift` exactly; the copies are kept in lockstep by
`tests/shift-parity.test.ts` (do not edit one without the other).

**Nav** — the `NAV_LINKS` array (`Work · Lab · Notes · About`) is the
single source; Colophon is linked in the footer.

---

## Cross-cutting conventions

Patterns every component obeys. Enforced by review, tests, and the global CSS.

**Zero-JS default.** Components server-render complete. The `OutcomeMetrics`
count-up and `ShiftToggle` each render their
final/static state first and enhance only when capability and
`prefers-reduced-motion` allow. Portrait image activation and its no-JS fallback
follow the [Portrait contract](#portrait). The `ProjectTree` and `WorkingModel`
drawings are the only surfaces the server cannot render: a canvas needs script, and
`scripting: none` swaps in a list of the projects or of the steps. New JS needs the
same justification.

**Day/night shift.** One token set; `[data-time="day"]` re-pins hues. Anything
that must differ per shift toggles off `:global(html[data-time="day"])` in CSS —
never a second render (`Portrait`, `ShiftToggle` are the reference idiom). The
pre-paint head script guarantees no flash.

**Semantic colour (`DESIGN.md` §2).** `--signal` is the *only* accent —
status, active, focus. `--moss` means "shipped/positive" and nothing else. Don't
introduce a third accent or recolour for decoration.

**Motion budget (`DESIGN.md` §9).** The site-wide motion contract lives in
[`DESIGN.md`](../../DESIGN.md#9-motion-budget-eight-moments-plus-the-toggle) (eight existing
moments, 150 to 200ms hover/focus transitions, and the approved
`expressive-micro` rule allowing 200 to 350ms eased transitions on new data bars
and scroll-in panels). Reduced motion: CSS moments respect the global guard
(which zeroes duration *and* delay); JS moments self-disable via `matchMedia`.

**Accessibility baseline (`DESIGN.md` §11).** WCAG AA in *both* shifts (axe +
manual before release), skip link, visible `--focus-ring`, semantic HTML,
decorative layers `aria-hidden` with the meaning in adjacent text. Small text
(≤13px) sits on `--ink-soft`, never `--ink-mute`.

**Contract locks.** Some values are enforced across files: the shift storage
keys/attributes (`src/lib/shift.ts` ↔ the head script, guarded by
`shift-parity.test.ts`), and semantic status→tone (`StatusChip`). Change these at
the source, not the call site.

---

## Coverage & gaps

`src/components` holds 58 component files: 2 loose files and 56 in 30 folders (`.astro` and `.tsx`). This page covers the shared components and these families:
the `Explorable` set, `LabTemplate`, `LabToolPage`, `AiUsage` and the approved lab
component selections (2026-12-20), `LeadScoringStory` (added 2026-11-18), and `CallTieringStory` and
`CxStrategyStory`. It does not yet document AgentFleetDay, AiChatbotStory, EscalationCalc, EvalsEvidence, EvalsRunFlow, MacMemoryFit or RelocationSystemDiagram.

**Resolved:** the duplicate status chip in `CaseStudy/index.astro` was folded
into `StatusChip` (styling was already byte-identical); the dead
`docs/design/tokens.css` (retired trail-map era, imported nowhere) was deleted;
the section-head pattern (six near-verbatim copies) was extracted into
`SectionHead`, `.sr-only` (three copies, two implementations) into a global
utility, and the eight ad-hoc container widths + split 640/680px stacking
breakpoint consolidated onto `--w-prose`/`--w-shell`/`--w-page` + a single
680px breakpoint (2026-07-12). `DESIGN.md` §9 now lists all eight motion moments
plus the `expressive-micro` rule for new data bars and scroll-in panels, and
the `.pullquote` and `.fn` rows above now match `global.css`
(since restyled, not `--moss`). `ReadingRoom`'s two side rails, their unused
margin-note, tag and contents features, and `.mnote` were removed (2026-12-23).

---

*Generated 2026-07-11 from `src/components/` and `src/layouts/BaseLayout.astro`.
Descriptive, not normative — design decisions live in `../../DESIGN.md` (this
repo's root spec).*
