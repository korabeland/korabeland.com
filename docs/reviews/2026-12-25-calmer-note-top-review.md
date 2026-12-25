# Calmer note top review

- **Base:** default branch
- **Passes run:** two independent Gemini reviews of the whole diff, without pictures
- **Outcome:** clean, no findings

The Codex loop did not run. Codex had reached its usage limit, so two Gemini models reviewed the change instead. A third, larger Gemini model ran out of time without an answer.

## Verification

- `pnpm verify`, `pnpm knip` and `pnpm test`: passed.
- Playwright: the note top, routes, hero delivery, keyboard focus, hit area and forced colors specs passed, and so did the notes accessibility and SEO tests.
- The new note top test failed on the old layout, then passed 10 runs of 10.
- The author looked at all 16 changed note baselines before replacing them. No other page's picture passed the 0.5% change threshold.
