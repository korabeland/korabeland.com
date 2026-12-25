# Plainer labels and fewer lines review

- **Base:** default branch
- **Passes run:** two independent Gemini reviews of the whole diff, without the baseline pictures: the change, then the fix from the first pass. A third read only the later removal of the link boxes on phones. The last request, to remove the "Copy address" button, had no independent review, because a change gets three rounds at most.
- **Outcome:** seven low findings, two applied and five left as they are

The Codex loop did not run. Codex had reached its usage limit, so two Gemini models reviewed the change instead. A third Gemini model gave no answer in two tries.

## Findings

1. **Low, applied.** The design guide said every page label adds something its title does not. The notes list and the colophon repeat their title, so that sentence is gone.
2. **Low, left as it is.** A label in the AI Chatbot satisfaction figure takes its line height from its box. That adds a pixel or two above the first bar.
3. **Low, left as it is.** In forced colours, the dot of a picked option in the Call Tiering matrix is 1px larger. The dot is placed on its own layer, so nothing around it moves.
4. **Low, left as it is.** A highlighted result made only of spaces would be drawn bold. Nobody can see a bold space, and no entry has one.
5. **Low, left as it is.** Work's section line keeps 8px of space above it now that its heading is hidden from view. The gap reads well at every width.
6. **Low, applied.** On phones, the AI SMS Pilot test left its block early, which would also have skipped any test added after it. Only the test that presses the links is now limited to wide screens.
7. **Low, left as it is.** That page's phone test would miss boxes hidden from screen readers and still drawn. The page picture at 375px would show them.

## What the owner approved

The owner read all 13 wording changes and approved them as written. The figure Trace a finding goes because its text was only a placeholder.

The owner then asked for the two link boxes under the intro of AI SMS Pilot to go on phones. They read "80/20 random holdout" and "4 contract protections". No other page has boxes like them. The page still states the 80% and 20% split and names each of the four protections, so no fact is lost. The shortcut to each figure is.

Last, the owner asked for the "Copy address" button to go. It sat beside the email link in one shared component, so it is gone at every width from the footer, the "Get in touch" panel, the end of each case study, About and Home. The email and LinkedIn links stay. A visitor without a mail app now copies the address by hand. The footer shows only the word "Email", so there they copy the link's address.

## Tests removed or changed

- "trace a finding interactive figure switches two generic chains by click and horizontal keyboard controls" and "the finding tabs have room for their whole focus outline" went with the figure they tested.
- The test for the page without scripts lost its lines about that figure. It still checks the figures that stay.
- "the AI Chatbot figures are numbered in page order" became "no case study figure carries a number", because figures no longer have numbers.
- The AI SMS Pilot page test expects no link boxes on phones, and presses them only on wide screens.
- "clipboard fallback restores focus to copy address button when writeText rejects" went with the button it tested.
- The contact tests lost their lines about that button. The Home and footer one now expects the two links and no button, and the 44px check on phones looks for links alone.

## Verification

- `pnpm verify`, `pnpm knip` and `pnpm test` (756 tests): passed.
- Playwright: the case study, routes, experience and skills, focus, surfaces, provenance, text size and layout fault specs passed (159 passed, one skipped because it needs a built site).
- All 80 page pictures match the new baselines. The 32 that changed belong to eight pages: Work, About, the colophon and five case studies. Each was looked at beside its old version, and only the intended changes were there.
- Each new or edited test was run once on code with the fault put back and failed. After the repair, the edited figure tests passed ten runs in a row with no retries.
- After the link boxes went, only the 375px picture of AI SMS Pilot changed again. It is 124px shorter, and the rest of the page is the same.
- After the "Copy address" button went, all 80 page pictures were taken again and compared row by row. Only the footer and the contact rows changed, plus one-pixel shifts on About below its contact row. Five captions in the Relocation Playbook pictures also moved to wording already on the default branch. The footer is identical on all 20 pages at each width.
