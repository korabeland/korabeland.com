# Lab template

The dev-only job budget example provides a working starting point for lab tools. Its numbers are illustrative, not prices or measured results. The server renders the initial cost and verdict; JavaScript changes both when the slider moves.

Copy the file matching each bounded job:

- `src/components/LabTemplate/data.ts`: input values and slider bounds.
- `src/components/LabTemplate/logic.ts`: pure calculations and verdicts.
- `src/components/LabTemplate/Control.astro`: a labelled native range input.
- `src/components/LabTemplate/ReadoutRow.astro`: a server-rendered result.
- `src/components/LabTemplate/LabTemplate.astro`: composition and client enhancement.
- `src/components/LabToolPage/lab-controls.css`: the panel and control styles every tool shares. Import it from the tool component and use it as is.
- `tests/lab-template.test.ts`: pure logic checks with worked expectations.
- `tests/e2e/lab-template.spec.ts`: rendered interaction, themes and accessibility checks.

The route uses `src/components/LabToolPage/LabToolPage.astro` for the back link, heading and text sections. A cloud owner creates the route and adds a published tool to `src/lib/lab-tools.ts`. `LabTools.astro` renders the shared list on the lab index and the dev-only fixture. The lab index hides the tools section while the list is empty. Preview this example at `/dev/lab-template-preview`; the route returns 404 in production.

Checks:

```sh
pnpm exec vitest run tests/lab-template.test.ts
DEV_PORT=4399 pnpm exec playwright test tests/e2e/lab-template.spec.ts
pnpm verify:all
```
