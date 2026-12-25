# Plainer labels and fewer lines review

- **Base:** default branch
- **Passes run:** two independent Gemini reviews of the whole diff, without the baseline pictures: the change, then the fix from the first pass
- **Outcome:** five low findings, one applied and four left as they are

The Codex loop did not run. Codex had reached its usage limit, so two Gemini models reviewed the change instead. A third Gemini model gave no answer in two tries.

## Findings

1. **Low, applied.** The design guide said every page label adds something its title does not. The notes list and the colophon repeat their title, so that sentence is gone.
2. **Low, left as it is.** A label in the AI Chatbot satisfaction figure takes its line height from its box. That adds a pixel or two above the first bar.
3. **Low, left as it is.** In forced colours, the dot of a picked option in the Call Tiering matrix is 1px larger. The dot is placed on its own layer, so nothing around it moves.
4. **Low, left as it is.** A highlighted result made only of spaces would be drawn bold. Nobody can see a bold space, and no entry has one.
5. **Low, left as it is.** Work's section line keeps 8px of space above it now that its heading is hidden from view. The gap reads well at every width.

## What the owner approved

The owner read all 13 wording changes and approved them as written. The figure Trace a finding goes because its text was only a placeholder.

## Tests removed or changed

- "trace a finding interactive figure switches two generic chains by click and horizontal keyboard controls" and "the finding tabs have room for their whole focus outline" went with the figure they tested.
- The test for the page without scripts lost its lines about that figure. It still checks the figures that stay.
- "the AI Chatbot figures are numbered in page order" became "no case study figure carries a number", because figures no longer have numbers.

## Verification

- `pnpm verify`, `pnpm knip` and `pnpm test` (756 tests): passed.
- Playwright: the case study, routes, experience and skills, focus, surfaces, provenance, text size and layout fault specs passed (159 passed, one skipped because it needs a built site).
- All 80 page pictures match the new baselines. The 32 that changed belong to eight pages: Work, About, the colophon and five case studies. Each was looked at beside its old version, and only the intended changes were there.
- Each new or edited test was run once on code with the fault put back and failed. After the repair, the edited figure tests passed ten runs in a row with no retries.
