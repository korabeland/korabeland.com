# Write-up text sizes review

- **Base:** default branch
- **Passes run:** one independent review of the whole diff by a fresh Claude session, with the before and after pictures of the ten changed pages
- **Outcome:** one finding, applied; two notes, left as they are

The Codex loop did not run. Codex had reached its usage limit, so a fresh Claude session that had not seen the work reviewed the change instead.

## Findings

1. **Medium, applied.** The saved pictures of the ten changed pages still showed the old look, because the commit that refreshed them was lost when the branch was brought up to date. The pages were rendered again, each of the 38 changed pictures was looked at, and only those pages' pictures were committed.

## Notes left as they are

1. The test for repeated figure marks names the five case studies by hand, so a sixth would not be covered. Every mark comes from the one shared `Figure` component, and nothing a reader sees depends on the list.
2. In the call attempts table, a row line steps by one pixel beside the first column. The neighbouring table already had the same step, on more rows than it has now.

## Verification

- `pnpm verify`, `pnpm knip` and `pnpm test`: passed.
- Playwright: the case study, colophon, relocation diagram, routes, provenance, focus and layout fault specs passed, and so did the screenshot and accessibility tests of the ten pages.
- A browser count of computed text sizes on the ten pages, at 1280px and 390px in both looks, found none outside the named set except the page title, which follows the window. Before the change each page drew 8 to 14 sizes; now each draws 6 to 9.
- The new size test failed on the old pages and on a deliberately shrunken chart, then passed ten runs in a row.
