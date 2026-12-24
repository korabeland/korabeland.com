# Calm phone header review

- **Base:** default branch
- **Passes run:** one independent Gemini review of the whole diff, without the baseline pictures, then a five-part self-review by the author
- **Outcome:** four findings, one applied

The Codex loop did not run. Codex had reached its usage limit, so a small Gemini model reviewed the change instead. Two larger Gemini models ran out of time without an answer.

## Findings

1. **A press on blank page may not close the panel in iOS Safari** (medium): refuted. In Mobile Safari on an iOS 26.5 simulator, real taps on the introduction, on the blank space beside the button and on the tree all closed the panel.
2. **No test at the 680px boundary** (medium): applied. A new test checks that the header's button shows at 681px and the home page's button shows at 680px, never both.
3. **The folder count in `docs/design/components.md` rose by two** (low): refuted. The old count was one short. `src/components` now has 29 folders.
4. **Each copy of the button adds its own page listeners** (low): kept. The home page has two copies, and each listener returns at once while its panel is closed. One shared listener would need a list and a loop inside each handler for no change people would notice.

The self-review found nothing more to change.

## Verification

- `pnpm verify`, `pnpm knip`, `pnpm test` and `pnpm build`: passed.
- Playwright: all end-to-end, accessibility and SEO tests passed. The author looked at all 21 changed phone baselines before replacing them.
- Wider screens: 63 page pictures at 768px, 1280px and 1920px matched the default branch pixel for pixel.
