import { expect, it } from "vitest";
import { isInSitemap } from "../scripts/sitemap-filter";

// Intent: notes, tailored pages, /off-trail and dev previews stay unlisted. The
// first version of the rule matched those words anywhere in an address, so a
// future public page could have gone missing from the sitemap unnoticed.
it.each([
  ["/", true],
  ["/about", true],
  ["/lab/notes-search", true],
  ["/notes-and-sources", true],
  ["/work/off-trail-planner", true],
  ["/work/guides/for/advisors", true],
  ["/lab/dev/tools", true],
  ["/notes", false],
  ["/notes/cognitive-debt", false],
  ["/for/demo", false],
  ["/off-trail", false],
  ["/dev/skills-preview", false],
])("lists %s in the sitemap: %s", (path, listed) => {
  expect(isInSitemap(`https://korabeland.com${path}`)).toBe(listed);
});
