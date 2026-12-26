# Codex Review Loop: page start

- **Date:** 2026-12-25
- **Base:** origin/main
- **Passes run:** 2
- **Outcome:** clean

## Applied by the loop

- [quality/low] `tests/e2e/page-start.spec.ts`: the test skipped every link and status chip above a title, so a section label dressed as a link would have passed. It now names exactly what may stand above each page's title.
- [quality/low] `tests/e2e/page-start.spec.ts`: a missing page would have passed, because the not-found page has the same spacing. The test now checks the response status first.

## Escalated (not applied)

None.

## Verify

- `pnpm verify`, `pnpm knip` and `pnpm test`: pass.
- Browser specs run by name: `page-start`, ten times in a row, all passed. It fails on 24 of 25 pages as they were before this change, when the phone gap changes, and when a section label comes back as a link.
- Screenshot tests: all 80 pass against the refreshed pictures. Each refreshed picture was compared with the old one from the bottom up, and below the top of each page only the smoothing of text edges differs, because lines moved by part of a pixel.
