# Lab tools wording review

- **Base:** default branch
- **Passes run:** two independent Gemini reviews of the whole diff, without pictures: the change, then the fixes from the first pass
- **Outcome:** nine findings, five applied and four left as they are; the second pass found nothing above low severity

The Codex loop did not run, because Codex had reached its usage limit. One Gemini model reviewed the change instead.

## What the owner approved

The owner read all 18 wording changes, old words beside new, and approved each one. The approval also covers removing three tests: two repeated the exact speed labels and notes of the model list, and one checked the closing counts that the agent fleet page no longer shows.

## Findings

1. **High, left as it is.** The review said the memory bar would float below the top of a phone's screen, by the height of the site header. The header's height is set to zero on phones, and the bar sat at the top there.
2. **Medium, left as it is.** The review said keyboard focus could land under the memory bar. A check of about 34,000 scroll positions, from 375px to 1280px wide, found no focused control hidden.
3. **Medium, applied.** In the calculator, the result line compared prices as shown but the colors compared them unrounded. A stated tie could look like a cloud win. Both now compare the prices as shown.
4. **High, left as it is.** The review asked for the two model list tests back. The owner approved removing them.
5. **Medium, left as it is.** The review said the memory bar test would pass with the bar broken. The test failed when the pinning, its position or the scroll margin was broken.
6. **Medium, applied.** The slider test matched part of each label, so a bracketed unit could have come back unseen. It now matches the whole label.
7. **Low, applied.** One test title still named the removed counts, and is corrected. The exact words of the agent fleet note are not pinned in a test, because no other code depends on them.

The second pass added two:

8. **Low, applied.** The slider test read each value only after moving the slider, so a page that opened with raw numbers for a screen reader would have passed. It now checks the starting values too.
9. **Low, applied.** Two calculator functions took the same two prices in opposite order, which a later caller could swap unseen. Both now take them in one order.

## Verification

- `pnpm verify`, `pnpm knip`, `pnpm test` and `pnpm build`: passed.
- Playwright: the specs of the three tools, the diagram captions, accessibility and page metadata passed, and so did the screenshot tests of the Lab write-ups.
- Each test added or edited failed when what it guards was broken, then passed ten runs in a row.
- The author looked at each changed page at 375px and 1280px, by day and by night. The picture comparison in CI does not cover the three tool pages.
