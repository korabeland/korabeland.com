# Codex Review Loop — inf/hide-the-notes-section-of-your-website-62e9

- **Date:** 2027-01-01
- **Base:** origin/main
- **Head at completion:** 6b98893
- **Passes run:** 3
- **Outcome:** stopped: iteration cap

The reviewer ran with user settings, plugins, app connectors and web search off.

## Applied by the loop

- [bug] `vercel.json`: narrowed the noindex header to the notes pages. It had also covered the Personal OS picture that a public Lab page shows.
- [quality] `tests/e2e/routes.spec.ts`: the link check now also catches full `https://korabeland.com/notes` links.

## Escalated to Korab (NOT applied)

- [bug/low] `astro.config.mjs`:129 — codex suggested: match only `/notes` and addresses that start with `/notes/` in the sitemap filter, because a future page such as `/work/notes-on-retention` would be left out too — escalated because: protected file. No page is affected today, and the `/dev/` and `/for/` rules beside it match the same way.
- [quality/medium] `tests/visual/seo.spec.ts`:395 — codex suggested: move the sitemap check into the checks that run after a build, because the browser tests run against the development server, where the sitemap check skips — escalated because: it changes the build checks, and the gap was there before this change. The built sitemap was read by hand and lists no notes.
- [bug/medium] `docs/ask-release-questions.md`:426 — codex suggested: add wording about Korab's role to About, because Ask no longer returns a direct answer to "Is Korab a software engineer?" now that notes are out of its search — escalated because: the words on the page are Korab's to choose.

## Not applied

- [bug/medium] `vercel.json`:16 — a note whose address holds a period would miss the noindex header. No note has one today. A new note given such an address would still be out of the menu, the sitemap and Ask, but would need its own rule here.
- [quality/low] `tests/e2e/routes.spec.ts`:308 — the link check does not resolve relative links such as `../notes`. The site writes its links from the root.

## Reverted

None.

## Verify

- Final `pnpm verify && pnpm test`: pass (760 tests, 0 errors). `pnpm build` passed with its 9 smoke checks.
- Browser specs run by name: routes, ask-panel, page-start, keyboard-focus, note-top, phone-header, hit-areas, contact-links, forced-colors-focus, seo
- Screenshot tests run by name: none after the applied fixes, which cannot change a page's look. Every page was pictured before them, for the baseline reseed.
