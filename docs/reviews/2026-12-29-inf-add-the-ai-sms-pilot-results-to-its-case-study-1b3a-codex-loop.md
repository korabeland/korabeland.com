# Codex Review Loop — inf/add-the-ai-sms-pilot-results-to-its-case-study-1b3a

- **Date:** 2026-12-29
- **Base:** origin/main
- **Passes run:** 3
- **Outcome:** stopped: iteration cap

## Applied by the loop

- [quality] `docs/ask-release-questions.md`: P04 quotes each of the three holdout comparisons as its own evidence, so changing one of them fails the check.
- [quality] `tests/sms-pilot-story.test.ts`: the unit test's name no longer claims to check section order. The browser test owns the order.

## Escalated

The page wording was approved before this review, so none of these were changed.

- [quality/medium] `index.mdoc`: the 36% and 4% do not say which leads each one covers.
- [quality/medium] `index.mdoc`: the three comparisons set leads who engaged against the whole holdout group. The page names both groups and does not say the difference is the agent's effect alone.
- [quality/medium] `index.mdoc`: the time saved and faster applications have no figure beside them.
- [quality/medium] `src/lib/about.ts`: the sentence names the holdout just before 36% and 4%, so 4% could be read as the holdout's rate.
- [quality/low] `index.mdoc`: the plan names all partners, and an earlier sentence says each partner had a custom agent.
- [quality/medium] Ask search: a question about the pilot's results returns 36% against 4%, not the three comparisons. Questions about Call Tiering's results miss its outcome section in the same way, so the cause is the ranking and not this page. The suggested fix renames an approved heading.

## Not applied

- [simplification/low] `src/components/SmsPilotStory/index.astro`: name the six sections instead of numbering them. `AiChatbotStory` uses the same numbered pattern, and the browser test now checks that each figure sits with its section.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass (760 tests)
- Browser specs run by name: sms-pilot-story, routes, case-study-top, small-page-faults
- Screenshot tests run by name: /, /work, /about, /work/ai-sms-pilot, /for/demo, at four widths
