# Small site faults review

- **Base:** default branch
- **Passes run:** one independent Gemini review of the code diff, without pictures
- **Outcome:** one finding, applied

The Codex loop did not run. Codex had reached its usage limit, so a Gemini model reviewed the change instead.

## Findings

1. **The widened colophon diagram overhangs the title where a scrollbar takes room** (low): applied. Its width was worked out from the window, which includes the scrollbar. It now comes from the article's own width. The diagram check runs with a 15px scrollbar.

## Verification

- The diagram check failed at 768px before the fix, then passed 20 runs of 20.
- `pnpm test:visual`: 497 passed, 3 skipped, with no baseline changed by this fix.
