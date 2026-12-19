# Codex review loop: story section tests

- **Date:** 2026-12-19
- **Base:** origin/main
- **Reviewed head:** 856578bbdd64201447e242c1b8d8bdca376ed392
- **Passes run:** 3
- **Outcome:** clean

## Applied by the loop

- Assert the text and order of blocks around figure placement.
- Assert the text and order of blocks returned by section slicing.

## Escalated

None.

## Reverted

None.

## Verify

- `pnpm verify:all`: pass.
- The focused tests passed ten consecutive runs; isolated reversed-block mutations failed as expected.
