---
version: alpha
name: Working Systems
description: >-
  korabeland.com, a career portfolio drawn as a set of working systems:
  clean white by day, black at night, one yellow accent, and a type family
  made for easy reading.

# Each colour has a `-night` (default) and a `-day` value. The cascade that
# swaps them lives in src/styles/tokens.css. Keep the two in step.
colors:
  # Night
  paper-night: "#000000"
  paper-2-night: "#141416"
  ink-night: "#f5f5f7"
  ink-soft-night: "#a5a5ab"
  ink-mute-night: "#8e8e94"
  rule-night: "#2e2e33"
  signal-night: "#ffd21f"
  signal-edge-night: "#ffd21f"
  on-signal-night: "#111111"
  moss-night: "#5fd08a"
  moss-soft-night: "#1f4d31"
  # Day
  paper-day: "#ffffff"
  paper-2-day: "#f5f5f7"
  ink-day: "#111111"
  ink-soft-day: "#55555a"
  ink-mute-day: "#6b6b70"
  rule-day: "#dcdce0"
  signal-day: "#ffc400"
  signal-edge-day: "#111111"
  on-signal-day: "#111111"
  moss-day: "#1a7f45"
  moss-soft-day: "#bfe3cd"
  # `primary` is required by the format: the accent at night.
  primary: "{colors.signal-night}"

typography:
  display:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 40px
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: -0.02em
  section:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 24px
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.65
  body-md:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  meta:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: '"tnum" 1'
  meta-sm:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: '"tnum" 1'
  label:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: '"tnum" 1'

spacing:
  s-1: 4px
  s-2: 8px
  s-3: 12px
  s-4: 16px
  s-5: 24px
  s-6: 32px
  s-7: 48px
  s-8: 64px
  s-9: 96px
  s-10: 128px
  # The only three container measures on the site, see §4.
  w-prose: 680px
  w-shell: 960px
  w-page: 1280px
  # Mobile stacking breakpoint, equal to w-prose. Repeated literally in CSS
  # because custom properties cannot be used inside @media.
  breakpoint-stack: 680px

rounded:
  none: 0px
  sm: 2px
  md: 4px
  full: 9999px

# Components pin the colour pairings that carry a contrast obligation in both
# shifts; the linter checks every background and text pair against WCAG AA.
# Entries with no text colour are lines and fills.
components:
  heading-night:
    backgroundColor: "{colors.paper-night}"
    textColor: "{colors.ink-night}"
    typography: "{typography.display}"
  body-text-night:
    backgroundColor: "{colors.paper-night}"
    textColor: "{colors.ink-soft-night}"
    typography: "{typography.body-lg}"
  panel-text-night:
    backgroundColor: "{colors.paper-2-night}"
    textColor: "{colors.ink-soft-night}"
    typography: "{typography.body-md}"
  recessive-meta-night:
    backgroundColor: "{colors.paper-night}"
    textColor: "{colors.ink-mute-night}"
    typography: "{typography.meta}"
  accent-button-night:
    backgroundColor: "{colors.signal-night}"
    textColor: "{colors.on-signal-night}"
    typography: "{typography.label}"
  accent-edge-night:
    backgroundColor: "{colors.signal-edge-night}"
    height: 1px
  shipped-chip-night:
    backgroundColor: "{colors.paper-night}"
    textColor: "{colors.moss-night}"
    typography: "{typography.meta-sm}"
  hairline-night:
    backgroundColor: "{colors.rule-night}"
    height: 1px
  status-pulse-halo-night:
    backgroundColor: "{colors.moss-soft-night}"
  heading-day:
    backgroundColor: "{colors.paper-day}"
    textColor: "{colors.ink-day}"
    typography: "{typography.display}"
  body-text-day:
    backgroundColor: "{colors.paper-day}"
    textColor: "{colors.ink-soft-day}"
    typography: "{typography.body-lg}"
  panel-text-day:
    backgroundColor: "{colors.paper-2-day}"
    textColor: "{colors.ink-soft-day}"
    typography: "{typography.body-md}"
  recessive-meta-day:
    backgroundColor: "{colors.paper-day}"
    textColor: "{colors.ink-mute-day}"
    typography: "{typography.meta}"
  accent-button-day:
    backgroundColor: "{colors.signal-day}"
    textColor: "{colors.on-signal-day}"
    typography: "{typography.label}"
  accent-edge-day:
    backgroundColor: "{colors.signal-edge-day}"
    height: 1px
  shipped-chip-day:
    backgroundColor: "{colors.paper-day}"
    textColor: "{colors.moss-day}"
    typography: "{typography.meta-sm}"
  hairline-day:
    backgroundColor: "{colors.rule-day}"
    height: 1px
  status-pulse-halo-day:
    backgroundColor: "{colors.moss-soft-day}"
---

# DESIGN.md: korabeland.com

**System: "Working Systems"**, adopted 2026-12-22. It supersedes "The Operator's Console" (2026-07-03). The site is a career portfolio whose job is to get interviews: a hiring manager answers *who is this, what does he do, is he good, how do I reach him* in ten seconds. It should be very easy to read, plain in its surfaces, and clear about the one thing on each screen that matters.

This file is the source of truth for korabeland.com's design system.

| Layer | Lives in | Role |
|---|---|---|
| Design decisions (this file) | `DESIGN.md` prose | Source of truth: edit here first |
| Declared tokens | `DESIGN.md` frontmatter | Machine-readable mirror; what the linter checks |
| Applied tokens | `src/styles/tokens.css` | The cascade every component reads, including the shift swap |
| Component catalogue | `docs/design/components.md` | Each component's props, variants, states, a11y |

The file follows the [DESIGN.md format](https://github.com/google-labs-code/design.md) (spec version `alpha`). Check it with:

```bash
npx @google/design.md lint DESIGN.md
```

Zero errors and zero warnings is the bar. The format has no theme variants, so the two shifts are encoded by suffix (`signal-night`, `signal-day`) and the `[data-time="day"]` cascade lives only in `tokens.css`.

---

## 1. Principles

1. **Proof over polish.** Case studies with outcomes are the product; the design frames them.
2. **Every number real.** No fabricated stats. Numbers derive from content collections or approved case-study facts.
3. **Easy to read first.** One hyperlegible family, sentence case, no small uppercase labels.
4. **One accent.** It marks what matters and never colours text.
5. **Plain surfaces.** White or black, one panel tint, hairlines.
6. **Understated confidence.** No banner, no hype, no exclamation marks.

## 2. Colour: black at night, white by day

Night is the default. `[data-time="day"]` is the day shift. There is no warm or tinted paper: the ground is `#ffffff` or `#000000`.

| Token | Night (default) | Day | Role |
|---|---|---|---|
| `--paper` | `#000000` | `#ffffff` | Ground |
| `--paper-2` | `#141416` | `#f5f5f7` | Raised panel |
| `--ink` | `#f5f5f7` | `#111111` | Text |
| `--ink-soft` | `#a5a5ab` | `#55555a` | Secondary text |
| `--ink-mute` | `#8e8e94` | `#6b6b70` | Recessive meta |
| `--rule` | `#2e2e33` | `#dcdce0` | Hairlines |
| `--signal` | `#ffd21f` | `#ffc400` | The accent, as a fill, dot or thick underline |
| `--signal-edge` | `#ffd21f` | `#111111` | Borders, strokes and outlines that carry meaning |
| `--on-signal` | `#111111` | `#111111` | Text on an accent fill |
| `--moss` | `#5fd08a` | `#1a7f45` | Semantic "shipped/positive" only |
| `--moss-soft` | `#1f4d31` | `#bfe3cd` | Shipped fill and halo |

**Accent rules.** Yellow is 1.6:1 against white, so it cannot carry meaning alone by day:

- Never set text in `--signal`. Links read in ink with an accent underline.
- A yellow fill, bar, dot or thumb gets a `--signal-edge` outline, which is ink by day and disappears into the yellow at night.
- A line or border that means something uses `--signal-edge`.
- Text on a yellow fill uses `--on-signal`.
- The day focus ring is ink (`0 0 0 2px var(--paper), 0 0 0 4px var(--ink)`); at night it is the accent.

**Data colours.** A chart that compares several AI makers may give each maker one hue, and each of its models one shade of that hue. The colours stay inside that chart and its list, never colour text or a control, and are defined in the component for both shifts. A list or table beside the chart names every part, so colour is never the only key. `/ai-usage` is the one chart that has them. A chart of one series needs no data colours.

Contrast against paper, night / day: `--ink` 19.29 / 18.88, `--ink-soft` 8.57 / 7.41, `--ink-mute` 6.45 / 5.30, `--moss` 10.88 / 5.04. `--on-signal` on `--signal` is 13.03 / 11.82.

## 3. Typography

- **Atkinson Hyperlegible Next**, from the Braille Institute (SIL OFL 1.1), self-hosted through `@fontsource/atkinson-hyperlegible-next`. Weights 400, 500, 700, 800 and italic 400. Display and section headings are 800.
- `--font-code` is the system monospace, for real code only. No monospace web font ships, and labels, numbers and status text use the body face with `font-variant-numeric: tabular-nums` wherever digits align.
- **Sentence case.** No `text-transform: uppercase` and no added letter spacing on labels. Data from content and git keeps the case it was written in.
- **No joining dots or dashes** in a heading, a label, a caption or a list of skills: use a comma or "and". A short line of facts, such as a date and a reading time, keeps its dot, and so does a browser tab title.
- Nothing below 12px, the labels of a chart the page draws included: a chart that shrinks to fit its column must not shrink its words with it. Words inside a picture file belong to the artwork.
- **Write-up sizes.** Case studies, lab write-ups, their figures and the colophon use these sizes and no others. Code inside a line of text is smaller than the text around it, because its face is wider: 18px in 20px text, 16px in 18px, 13px in 16px and 12px in 13px.

  | Size | What it sets |
  | --- | --- |
  | Up to 80px | The page title, the one size that follows the window |
  | 32px, 24px on phones | A section heading |
  | 24px, 20px on phones | A heading inside a section |
  | 24px | A quote, a headline number |
  | 20px, 18px on phones | The intro and the reading text, its lists included; also a name that leads a row |
  | 18px | The one-line result, a figure's title |
  | 17px | The rows of the Outcome list and the field log |
  | 16px | Words in a figure that are read as sentences, the name of an item, a caption or note in the colophon |
  | 13px | A label, a choice, a table row, an item's detail, the notes under a figure |
  | 12px | The smallest marks: a chip, a column head, a chart's labels |
- Italic is rare: quotes only.
- A metric-matched Arial fallback ("Atkinson Fallback", `src/styles/global.css`) keeps the font swap from shifting layout.

## 4. Layout grammar

- **Header**: name, navigation (Work, Lab, Notes, About), a "Get in touch" button on an accent fill, contact details, and the day and night toggle. The current page has an accent dot before its name. On phones the header is two rows that scroll away: the name with the toggle at the right page margin, then the navigation. The contact button leaves the header there: on the home page it stands under the social icons at the left page margin, and other pages keep contact in the footer. In a window under 600px tall, such as a phone held sideways or a laptop at 200% zoom, the header scrolls away too.
- **Footer**: name and plain links; hover draws an accent underline.
- **Home opening**: headline, intro and project picker on the left, one tree on the right standing on the edge of a full-width `--paper-2` panel holding the steps, caption and "Read about" link. Work proof follows directly. On phones the picker becomes previous and next buttons inside the panel.
- **Outcome ledger**: the home project lists are rows of `name · datum · optional status chip`, hairline-separated, tabular numerals.
- **Lab topics**: `/lab` opens with what the lab is, then one section per topic. The topic's pick is a `--paper-2` panel with a picture beside its name, datum, kind and optional status chip, stacked on phones. The rest are hairline rows of `name · kind · optional status chip`.
- **Tailored page** (`/for/<slug>`): a very large "Prepared for" title at page width (`.t-title`), then one centred reading column, body copy 20px, 18px on phones. Its selected work is shown as machine panels, which run to `--w-shell`.
- **Share picture**: one for the whole site, 1200 by 630, always on black. The name and positioning line sit on the left and the home page's finished tree stands on the right, with yellow only on the tree's one group that matters.
- **Case study list**: `/work` is the plain list, one `name · datum` row per case study with no pictures, stacked on phones. Each name carries the accent underline of a link, so rows look clickable without hover. A case study's pictures live on its own page.
- **Machine panels**: a tailored page's selected work is the same list as `--paper-2` panels, two across and one on phones. Each panel shows its project's small machine at its last step, as a still picture, above the name and datum. On phones the name and datum come first and the picture sits below them. A project with no machine takes a full-width panel of words.
- **Case study page**: the title and intro start at the page's left edge, up to 80px. The project's working model comes next, as wide as the page: the machine on the page's own ground, then its steps and caption on a `--paper-2` panel. Everything under it sits in one centred reading column, body copy 20px, 18px on phones. Below the model, only a wide diagram may run past the column, and never past the page. Up to 900px wide the column starts at the title's edge, because centring would leave a step of only a few pixels. The project's one-line result stands under the intro at every width. On phones the page ends with the contact links.
- **Fact strip**: top of each work case study, Role / Team / Span, one hairline row each. Lab projects omit it.
- **Result, stated twice**: outside its story, a write-up gives its result in at most two places. One short statement comes before the story, and the full metrics block comes after it, with how each number was measured. The short statement is the line under the intro. A write-up with no such line, as on lab projects, shows a strip of its first two metrics instead, never both.
- **Figure mark**: a figure in a write-up says once whether it is drawn or measured. "Illustrative" is a chip beside the figure's label, or above its title when it has none, and the note saying what is drawn carries no second mark. "Measured" labels the note that names the source of the numbers. When a figure has both notes, the illustrative one comes first, under the drawing it explains.
- **Figure label**: it names the subject in sentence case, such as "Evidence funnel". It carries no number, because no sentence refers to one, and a figure whose title already names the subject has no label. Steps that happen in order show plain digits.
- **Inside a figure**: the figure's frame is the only box. Groups in it are `--paper-2` tints with no outline and no dark left edge. An outline marks something a visitor can press, and a dashed one marks something drawn for illustration.
- **Choices in a figure**: the picked option shows a filled dot, a darker outline and a tint, so it reads without colour. Its words keep their weight, so nothing moves when a visitor picks.
- **Section head**: a label heading over a 1px `--ink` underline, optional more-link on the right. One component (`src/components/SectionHead.astro`). Inside a write-up, Outcome and Reflection use the section heading size, because they are parts of the story. Where the heading would repeat the page title, as on `/work`, only a screen reader gets it and the line stays.
- **Page start**: every page starts the same distance under the header, 24px on phones and 48px above that. The title comes first, or the back link on a page inside a section. No small label above the title names the section, the page or the kind of page: the navigation and the title already do. Only two things may stand between the back link and the title, because nothing else on the screen says them: a lab project's status chip, and the name two case studies share. The home page above 680px is the exception: its words centre beside the tree.
- **Page title**: About, the colophon, the not-found page and tailored pages open with one very large title at page width (`.t-title`), then a single reading column. The index pages, `/work`, `/lab` and the notes list, take a smaller title.
- **Note page**: everything sits in the reading column on one left edge, so the writing starts soon: the back link, the title at the `display` size (40px, 32px on phones), the intro, then one quiet line with the date and the reading time. A picture or video, when the note has one, comes next, then the text.
- **About**: one reading column up to 1200px, centred from 1024px. From 1200px each section puts its label on the left and its detail on the right, inside `--w-page`. On phones one row under the title links to its hiring details, experience, skills and contact. A role's main result is bold inside its sentence and is not repeated beside it.
- Sharp radii (0 default), 1px hairlines, left-aligned everything.
- **Three content widths** (`--w-prose` 680px, `--w-shell` 960px, `--w-page` 1280px). Prose, note bodies, About, the colophon and case-study body copy sit on `--w-prose`; index shells on `--w-shell`; outer chrome, page titles and case-study titles on `--w-page`. No other container max-widths; `ch` caps on text blocks are fine.
- **One mobile stacking breakpoint: 680px.** Custom properties cannot reach `@media`, so it is repeated literally. The case-study column's 900px alignment, and notes, About and the colophon keeping their text on the page's left edge below 1024px and centring it above, are different jobs. About's two label columns appear at 1200px. The colophon's wide diagram appears at 1280px; phones and tablets get the tall one, because the wide one's words shrink with it.

## 5. Elevation & depth

There is none. Hierarchy comes from 1px hairlines, one panel tint and the accent. No shadows, blur, glass or translucency. Two `box-shadow` uses are not elevation: the accent's inset edge and the status-dot pulse halo.

## 6. Shapes

`0` is the default radius for boxes, cards and buttons. `2px` on input corners, `4px` on scrollbar thumbs and chips that need it, `9999px` only for circles and pills.

## 7. Components

Props, variants, states and accessibility notes live in `docs/design/components.md`. The token block here is the style contract the linter checks.

**Day and night toggle.** A drawing with no words: a plank tips and the ball rolls from the sun to the moon. It is one button, named "Day shift" with `aria-pressed`, and it does not animate when reduced motion is set. It is 80 by 44px, 64px wide on phones, and hidden until its script runs.

**Component selection.** Native HTML controls and site tokens come first. Copy-in shadcn/ui layouts are used selectively, styled with these tokens, adding no runtime packages. Before building a new UI component, check public component libraries for accessibility, licence, dependencies and fit, and shortlist candidates before adopting one. The `/lab` tool selections are recorded in `docs/design/components.md#lab-component-selection`.

## 8. Do's and don'ts

- **Do** use the accent for one thing per view: the action, the current page, or the datum that matters.
- **Don't** set text in the accent, or draw a meaningful yellow line on white without an ink edge.
- **Don't** introduce a second accent. Green is semantic and never decorative, and data colours stay inside their chart (§2).
- **Don't** add uppercase transforms, letter-spaced labels or a monospace face for labels.
- **Don't** add a container max-width or reach for a shadow.
- **Do** check both shifts before shipping anything that touches colour.
- **Do** run the linter after editing tokens, and change values here before `tokens.css`.

### Fewer words and fewer lines

These rules come from a public post on X by grant (@gwevans6), 22 Dec 2026, which lists 40 rules for interfaces that AI helps build. They are reworded here and checked against every page. The post's own text is not copied.

- **Do** delete a line a visitor can act without, before you try to reword it.
- **Do** give each fact one place on a page. A case study's result is the exception, and section 4 says where its two places are.
- **Do** use the visitor's words, plain and literal, and one word for one idea across the site.
- **Do** give an input one label with no extra line under it, and show a unit once, beside its value. Put a control beside what it changes.
- **Do** keep a count only when a visitor would use it.
- **Do** reuse the component that already does the job, and give its siblings the same change.
- **Don't** put a small label over a title when the title or the navigation already says it.
- **Don't** number a heading or a figure that nothing refers to. Number steps.
- **Don't** put a box inside a box. Try space first, then a tint, then a hairline.
- **Don't** run a dark line down the left edge of a panel. The line beside a quote is the one use.
- **Don't** put a loose callout box on a phone. A note stays in the flow of the text, or it goes.
- **Don't** add a copy-address box or button. The email link is the way to get in touch.
- **Do** judge your own page before anyone else does, at phone and laptop width, by day and by night. Write down what is weak and fix it. Then look once more for something to delete.

Three tips from the same post are not followed, and the site keeps its current form:

- **Tooltips for secondary explanations.** Phones have no hover, so a phone visitor would miss the text. Keep the note on the page.
- **Full-width text.** The reading column stays at 680px. Lines already run 58 to 78 characters, inside the 80 characters the W3C advises.
- **Badges only for exceptions.** "Shipped" and "In flight" stay, because they tell a visitor what is finished, and the style guide asks for honest status.

## 9. Motion budget: eight moments, plus the toggle

1. Ledger rows stagger in once on page load (about 40ms a row, opacity and 4px rise).
2. The availability status dot breathes, the `StatusChip` pulse variant.
3. Reading-progress meter on case-study pages.
4. The home page tree: one tree changes shape for each project, and d3-force keeps its leaves apart. It plays through the five projects once, from AI Chatbot to Relocation Playbook, and stops; a visitor can pause, pick a project or step through it. Leaves move aside for a mouse and come back. With reduced motion each shape is drawn finished and nothing plays by itself. In high contrast mode the drawing keeps the site's own colours and ground. Without JavaScript a plain list of the projects takes their place.
5. Metric readouts count up when scrolled into view.
6. The About page portrait returns a glance: its painted eyes track a fine pointer near the image and make eye contact when it pauses or crosses the face.
   - **Envelope.** About page only. A proximity band around the image bounds engagement, travel eases with distance and is capped so it reads as a glance.
   - **Behaviour.** Saccadic, not pursuit: fixations and jumps with a small overshoot on the largest, contact reached by a fixation classifier, bearings converging without crossing. Day is alert (quicker, fuller travel), night is drowsy.
   - **Occlusion.** A painted iris and pupil sprite moves within a lid aperture, over a retouched sclera and under a fixed catchlight.
   - **Gates.** `pointer: fine` and not reduced motion. The rig mounts after load, reveals only when every layer has decoded, and the resting state is the static portrait. Image delivery follows the [Portrait contract](docs/design/components.md#portrait).
7. The call-effort comparison figure flips once from Before to After when it passes mid-viewport; a manual click locks the choice.
8. The working model on a project page: a small physics scene (matter-js) of balls, gates and dominoes. It loads and plays its steps once when a visitor reaches it, and stops; they can pause it, play it again or pick a step. Reduced motion and high contrast work as they do for the home page tree. Without JavaScript the steps are a plain list. CX Strategy has none.

The day and night toggle's roll (about half a second) answers the press and never plays on its own.

Hover and focus transitions stay at 150 to 200ms. Data bars and scroll-in panels may ease over 200 to 350ms. No new auto-loops. Every transition and animation respects `prefers-reduced-motion`: CSS motion is zeroed by the guard in `src/styles/global.css`, and JavaScript animation server-renders its end state and disables itself. Visual baselines run with reduced motion, so animated surfaces must render the same at rest.

## 10. Voice

All copy follows the `Personal_Brand` root `VOICE.md`, `STYLE.md` and `AUDIENCE.md`: plain English, no em dashes, understated confidence, honest limits, short sentences, no hype. Case-study facts are disclosure-cleared and immutable (see `docs/plans/2026-07-03-console-mvp.md` §Disclosure).

## 11. Accessibility

WCAG AA contrast, skip link, visible focus ring, 44px touch targets, keyboard navigation, forced-colors outlines, reduced motion, semantic HTML. Audit both shifts.

---

*History: v1 Inter and amber "calm front door" (2026-03), trail-map system (2026-04), The Operator's Console (2026-07-03), Working Systems (2026-12-22): white and black surfaces, one yellow accent, Atkinson Hyperlegible Next, sentence case and a drawn day and night toggle. The notes, About, colophon and not-found layouts followed on 2026-12-23, and so did the home page tree, in place of the machines, which moved to the project pages. Notes moved their title into the reading column on 2026-12-25. Write-ups and the colophon took one set of text sizes, and figures one mark, on 2026-12-25. Figures then lost their numbers and inner outlines, and About stated each result once.*
