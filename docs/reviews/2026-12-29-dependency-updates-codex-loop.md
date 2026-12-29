# Codex review loop: weekly dependency update

- **Date:** 2026-12-29
- **Base:** origin/main
- **Passes run:** 2
- **Outcome:** clean

## Applied by the loop

- Kept Pixelmatch on 7. Version 8 reports no difference for a faint grey change
  over 1% of an image, which version 7 catches.

## Escalated

None.

## Reverted

None.

## Verify

- `pnpm verify`, `pnpm test` (758 passed), `pnpm knip` and
  `pnpm audit --prod --audit-level=high` pass. `pnpm build` passed before the
  Pixelmatch change, which touches screenshot tooling only.
