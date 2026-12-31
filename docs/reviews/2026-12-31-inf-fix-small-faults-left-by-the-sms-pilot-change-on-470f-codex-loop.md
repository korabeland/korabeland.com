# Codex Review Loop — inf/fix-small-faults-left-by-the-sms-pilot-change-on-470f

- **Date:** 2026-12-31
- **Base:** origin/main
- **Head at completion:** c709ba3
- **Passes run:** 3
- **Outcome:** stopped: iteration cap

The reviewer ran with user settings, plugins, app connectors and web search off.

## Applied by the loop

- [bug] `src/lib/ask/search.ts` — "show me" questions no longer count as questions about results.
- [simplification] `src/lib/ask/search.ts` — blank lines in a whole results section are collapsed in one step.
- [bug] `src/lib/ask/search.ts` — "how" questions keep the passages that explain the method.

## Escalated (not applied by the loop)

- [bug/medium] `src/lib/ask/search.ts` — a measurement question without "how" lost the list of measures. Fixed after the third pass with the owner's approval, covered by a test, not re-reviewed.
- [quality/low] `src/lib/ask/search.ts` — a results section spanning two passages shows only the first (the AI chatbot outcome). The base branch showed less of it, so this is left as it is.
- [simplification/low] `src/lib/ask/search.ts` — shorter lookup of results passages, and one tokenize call instead of two. Left as it is: behaviour is the same either way.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass (765 tests)
- Browser specs run by name: ask-panel
- Screenshot tests run by name: every page, through the baseline reseed
