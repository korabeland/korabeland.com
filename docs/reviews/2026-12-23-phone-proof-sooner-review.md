# Phone proof-of-work review

- **Base:** default branch
- **Passes run:** one independent Gemini review of the whole diff, without the baseline pictures
- **Outcome:** three findings, none applied

The Codex loop did not run. Codex had reached its usage limit, so Gemini reviewed the change instead.

## Findings

1. **Copy button visible without JavaScript** (medium): refuted. The review expected the new phone rule to override the button's `hidden` attribute. With JavaScript off at 390px, the button is hidden on Home, About and a case study, because the base styles mark `[hidden]` as `!important`.
2. **`result` controls four things in `CaseStudy`** (low): kept. A work case study with no outcome would lose its phone contact links. All five have one, and `docs/design/components.md` lists what the prop does.
3. **The touch-target test loads some pages more than once** (low): kept. Each row stays independent, and the test takes a few seconds.

## Verification

- `pnpm verify`, `pnpm knip`, `pnpm test` and `pnpm build`: passed.
- Playwright: all end-to-end, accessibility and SEO tests passed. The author looked at all eight changed phone baselines whole before replacing them.
