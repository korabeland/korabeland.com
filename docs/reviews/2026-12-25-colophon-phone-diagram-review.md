# Colophon phone diagram review

- **Base:** default branch
- **Passes run:** two Codex passes over the whole diff: the change, then the fixes from the first pass
- **Outcome:** three low findings, two applied and one left as it is

## Findings

1. **Low, applied.** A window between 1279px and 1280px wide, which browser zoom can produce, matched neither width rule, so the wide drawing was squeezed into the reading column. The phone drawing is now the default and one rule at 1280px brings in the wide one.
2. **Low, applied.** The laptop test measured the drawing's edges without checking which drawing had loaded. It now checks that too.
3. **Low, left as it is.** The word size test would pass if the phone drawing grew past 400px on a tablet. The saved 768px picture of the page would show it, and larger words stay readable.

## Verification

- `pnpm verify`, `pnpm knip`, `pnpm test` and `pnpm build`: passed.
- Playwright: every test that names the colophon passed, including its screenshots at four widths and accessibility by day and by night.
- The diagram tests failed when laptops were given the phone drawing and when the phone drawing was capped at 250px. With the page restored they passed ten runs in a row.
- Of the 80 saved page pictures, only the colophon at 375px and 768px changed.
