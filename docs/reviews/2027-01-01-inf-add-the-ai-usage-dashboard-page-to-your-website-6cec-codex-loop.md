# Codex review loop: AI Usage Dashboard

- **Date:** 2027-01-01
- **Base:** origin/main
- **Passes run:** 3
- **Outcome:** stopped at the limit of three passes, with four points left as they are

## Applied by the loop

- [bug] `TokensByMonth.astro`: on a phone, the numbers over short bars were removed
  for screen readers too. They are now only out of sight.
- [bug] `docs/lab/ai-usage.md`: the first update that ends in 2027 has to add the
  start year to the page's opening sentence. The monthly steps now say so.
- [simplification] `FiguresTables.astro`: each table works out its cells from one row.
- [simplification] `TokensByMonth.astro`: the script loops over what it finds without
  copying it first, and each bar carries its own month and share.

## Not applied

- [medium] A model's part of a bar is left out when it would be under one pixel tall.
  The list and the table still count it, and no bar changes by more than about a pixel.
- [medium] The stripes cover every month between the first and last with missing
  records. Today those months follow each other. The counting note says what to do
  before a later month is marked.
- [low] A chart with no tokens in any month would draw wrong bars. The saved figures
  cannot produce one while earlier months stay as they are.
- [low] The file check does not insist that the first month is March 2026. The monthly
  steps say to leave earlier months alone.

## Reverted

None.

## Verify

- `pnpm verify`, `pnpm knip`, `pnpm test` (783 tests) and `pnpm build` with its 9 smoke
  checks pass.
- Browser specs run by name: `ai-usage.spec.ts`, `seo.spec.ts`, and the accessibility
  tests for `/ai-usage` and `/lab`, by day and night.
- Screenshot tests run by name: `/ai-usage` and `/lab` at all four widths.
