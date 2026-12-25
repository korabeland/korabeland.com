# Case study result stated twice review

- **Base:** default branch
- **Passes run:** one independent Gemini review of the whole diff, without pictures
- **Outcome:** two findings, both in the tests, both applied

The Codex loop did not run. Codex had reached its usage limit, so a Gemini model reviewed the change instead.

## Findings

1. **Medium, applied.** The AI SMS Pilot test looked for em dashes in the result line without first checking that the line is on the page, so it would have passed with the line missing. It now checks that the line is visible first.
2. **Low, applied.** The CX Strategy test no longer read the result once it left the fact strip. It now reads the result line in both looks, at phone and computer width.

## Verification

- `pnpm verify`, `pnpm knip` and `pnpm test`: passed.
- Playwright: the case study, working model, routes, provenance, header, layout fault and focus specs passed, and so did the screenshot and accessibility tests of every case study and lab write-up.
- The edited tests failed on the old layout, with the result line removed and with an em dash planted in it, then passed ten runs in a row.
- The AI Chatbot Overview heading moved from 1,330px to 1,153px down the page at 1280x800, and from 1,560px to 1,303px at 390x844.
