# Codex Review Loop: inf/show-the-whole-ai-chatbot-outcome-in-the-f0b5

- **Date:** 2027-01-01
- **Base:** origin/main
- **Head at completion:** 06ae521
- **Passes run:** 2
- **Outcome:** stopped: stall

The reviewer ran with user settings, plugins, app connectors and web search off.

## Applied by the loop

- [quality] `tests/ask-search.test.ts`: the test counts the answers that show the figures, so two partial answers no longer pass for one whole one.
- [simplification] `src/lib/ask/search.ts`: the duplicate check looks the section up once per passage.

## Escalated (not applied by the loop)

All three are low severity and change nothing a visitor sees. They are left as they are.

- [bug/low] `src/lib/ask/search.ts`: sort a section's passages by part number before joining them. The index already lists them in order, up to 100 parts per section; the longest results section has two.
- [quality/low] `tests/ask-search.test.ts`: pick the answers by section instead of by the figures they show. Each of the section's two passages holds one of the sampled figures, so a second answer from it is counted.
- [simplification/low] `src/lib/ask/search.ts`: look the section up once before joining its passages. Behaviour is the same either way.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass (762 tests)
- Browser specs run by name: ask-panel
