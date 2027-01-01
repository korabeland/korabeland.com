# Codex Review Loop: inf/show-the-whole-ai-chatbot-outcome-in-the-f0b5

- **Date:** 2027-01-01
- **Base:** origin/main
- **Head at completion:** 7cee622
- **Passes run:** 3
- **Outcome:** stopped: iteration cap

The reviewer ran with user settings, plugins, app connectors and web search off. The first two passes covered the question box. The third covered the whole branch, with the sitemap change added.

## Applied by the loop

- [quality] `tests/ask-search.test.ts`: the test counts the answers that show the figures, so two partial answers no longer pass for one whole one.
- [simplification] `src/lib/ask/search.ts`: the duplicate check looks the section up once per passage.

## Escalated (not applied by the loop)

None changes what a visitor sees today. They are left as they are.

- [bug/low] `src/lib/ask/search.ts`: sort a section's passages by part number before joining them. The index already lists them in order, up to 100 parts per section; the longest results section has two.
- [quality/low] `tests/ask-search.test.ts`: pick the answers by section instead of by the figures they show. Each of the section's two passages holds one of the sampled figures, so a second answer from it is counted.
- [simplification/low] `src/lib/ask/search.ts`: look the section up once before joining its passages. Behaviour is the same either way.

- [bug/medium] `scripts/check-built-site.ts`: read every file the sitemap index names, not only the first. The sitemap splits only past 45,000 addresses; it holds 17.
- [quality/low] `scripts/check-built-site.ts`: require every public page in the sitemap, not only About. This matches what the earlier browser test asked for, and `tests/sitemap-filter.test.ts` covers the rule that leaves pages out.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass (774 tests)
- `pnpm build`: pass, 17 public pages in the sitemap
- Browser specs run by name: ask-panel, routes, seo
