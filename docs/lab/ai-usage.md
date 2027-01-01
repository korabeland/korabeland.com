# AI Usage Dashboard

Route: `/ai-usage`, listed on `/lab` under "Running AI agents"
Component folder: `src/components/AiUsage/`
Figures: `src/components/AiUsage/figures.json`

The page shows two things month by month, from March 19, 2026: the tokens my AI
tools recorded, by model, and the pull requests I merged. This note says how
each figure is counted.

## Tokens

Token counts come from the records AI tools keep on my own computer. The count
reads dates, model names and token numbers, never what was asked or answered.

Every token falls into one of three kinds:

| On the page | What it counts |
|---|---|
| Read again | Text the provider had already read and kept, billed as a cache read |
| Other text read | All other input, including text the provider stored for later |
| Written | Everything the model wrote, its working notes included |

- **All providers count.** Each request counts once, even when a tool wrote it to
  more than one file or copied a conversation into a new one. A few records from
  two tools may still overlap, which could make the total up to 1% too high.
- **Months follow the calendar where I live.**
- **The first bar runs from March 19 to April 10.** One total for those dates is
  all that survives, so it cannot be split at the end of March. The April bar
  starts on April 11.
- **A finished month never changes.** Its figures are saved in the file once, so
  deleting an old record later cannot make a month smaller. An update adds the
  month that has just finished and leaves the others alone.

### Model families

Models are grouped into families, such as Claude Opus or GPT Luna. The list is
`FAMILIES` in `figures.ts`. A family gets on it only once its maker has announced
the model. GPT models outside Luna and Sol count as "Other GPT". The chart draws
the three smallest families as "All others", and the table lists each of them.

### Missing records

Nothing survives from before March 19, 2026. From April 11 to July most records
are gone, because Claude Code deletes its own after 30 days unless that setting
is changed. Those months have `recordsMissing` set to `true`, which draws the
stripes and adds the note in the table. Chats on AI websites and phone apps
leave no token count, so they are not included in any month. The real total is
probably higher than the page says.

Later months have smaller gaps, and December 2026 has the fullest records. Part
of its rise comes from that.

## Pull requests

- **What counts:** every pull request I opened that was merged, in the month it was
  merged. GitHub does not mark which ones used AI, so all of them count.
- **Public or private:** a pull request is public only when GitHub's own search
  returns it for `is:public`. Every other one counts as private, including any
  whose visibility cannot be read.
- **What is published:** one total for each month, and one public and one private
  total for the whole period. Private projects are never named.

Anyone can check the public total with the GitHub search the page links to. The
token counts and the private total cannot be checked by anyone else.

## What the page never does

- It never divides tokens by pull requests or adds them together, because neither
  explains the other.
- It never calls either figure effort, quality or value.

## The check on the file

`figures.json` is in a public repository, so `readFigures` in `figures.ts` accepts
only months, the listed families, whole numbers and the `recordsMissing` mark. A
name, a note, a cost, a daily date, a skipped month or an unlisted model stops
`pnpm test` and `pnpm build`.

## Monthly update

1. Count the month that has just finished, by the rules above.
2. Add it to the end of `months` in `figures.json`, and raise the public and private
   pull request totals to match.
3. Leave every earlier month as it is.
4. Look at the chart 320px wide, the narrowest phone. Each month narrows the columns,
   and `tests/e2e/ai-usage.spec.ts` fails when words collide.
5. In the first update that ends in 2027, add the start year to `src/pages/ai-usage.astro`:
   "March 19, 2026" in the description and in the opening sentence.

The stripes run from the first month with `recordsMissing` to the last. If a later
month ever loses its records, give it a band of its own first, or the complete
months between will look incomplete too.
