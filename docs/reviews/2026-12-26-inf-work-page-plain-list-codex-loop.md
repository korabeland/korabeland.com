# Codex Review Loop — inf/work-page-plain-list

- **Date:** 2026-12-26
- **Base:** origin/main
- **Head at completion:** the commit that adds this file
- **Passes run:** 2
- **Outcome:** stopped: stall

## Applied by the loop

- [simplification] `tests/e2e/work-pages.spec.ts` — the list test and the column test now share one list of case studies.

## Escalated to the site owner (NOT applied)

- [quality/medium] `tests/e2e/work-pages.spec.ts` — codex suggested a new development-only preview page holding all five projects as panels — escalated because: it adds a new guard. The picture checks now run on the demo tailored page, which has two projects, so the Call Tiering and AI Chatbot panels and the words-only panel are no longer checked in a browser. No page in the repository shows those three panels today.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass
- Browser specs run by name: work-pages (ten times in a row), routes, cx-strategy-story, lead-scoring-story, phone-header, contact-links, working-model
- Screenshot tests run by name: /work at four widths, with its accessibility checks in both shifts
