# Escalation break-even calculator

Status: copy, visuals, and component picks approved. Ready for the Qwen jobs (`p1-q1` through `p1-q8`) and wiring (`p1-wire`) once merged.

Route: `/lab/escalation-break-even`
Dev preview: `/dev/escalation-break-even-preview` (returns 404 in production)
Component folder: `src/components/EscalationCalc/`

All dollar and token figures in this spec are **illustrative until measured**. They model the shape of the tradeoff, not published vendor prices or measured runs on my machine. The page states this plainly beside the calculator.

## Audience note

Internal note for reviewers (do not publish on the page):
- Reader: hiring managers, peers, and builders trying to decide whether running a local AI model with a cheap monitor is worth the hassle compared to sending jobs straight to a cloud model.
- Want: one honest rule of thumb they can test with their own numbers, without hype.
- Offer: a small interactive calculator with three presets, plain formulas, and a clear verdict.
- Basis: positioning in `AUDIENCE.md` and the prompt for this project.

## Formula

Every job takes one of two paths:
1. **Cloud only:** pay the cloud price for the whole job.
2. **Local plus monitor (hybrid):** pay the local cost (electricity or small compute allowance), pay the cheap monitor to watch the run, and if the monitor flags a loop or failure, pay the cloud cost to take over.

Definitions (all dollar costs in USD per job):

- `cloudCost = jobSizeKTokens * cloudPricePerK`
- `localCost = jobSizeKTokens * localPricePerK`
- `hybridCost = localCost + monitorCost + takeoverRate * cloudCost`
- `savings = cloudCost - hybridCost` (positive means local plus monitor wins; negative means send it to the cloud)
- `breakEvenTakeover = (cloudCost - localCost - monitorCost) / cloudCost`
  - Raw algebraic value. If `localCost + monitorCost >= cloudCost`, this is `<= 0` (the hybrid never breaks even at any takeover rate).
  - If `cloudCost === 0`, return `0`.
- `breakEvenMonitor = cloudCost - localCost - takeoverRate * cloudCost`
  - Maximum monitor cost per job before the hybrid stops beating cloud only.

Verdict wording (`$X` is the gap between the two costs as shown, each rounded to the cent, so the three amounts on screen add up):
- Local plus monitor costs less: `Local plus monitor is $X cheaper`.
- Cloud only costs less: `Cloud only is $X cheaper`.
- Both round to the same cent: `Both cost the same`, in the green of a local win.

## Typed preset values (`src/components/EscalationCalc/data.ts`)

These are the exact values Qwen job 1 (`p1-q1`) writes into `src/components/EscalationCalc/data.ts`. Use only these values.

| Preset id | Label | `jobSizeKTokens` | `cloudPricePerK` | `localPricePerK` | `monitorCost` | `takeoverRate` |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `small-fix` | Small fix | 20 | 0.006 | 0.0002 | 0.04 | 0.15 |
| `test-file` | Test file (default) | 100 | 0.006 | 0.0002 | 0.05 | 0.30 |
| `refactor` | Refactor | 250 | 0.006 | 0.0002 | 0.08 | 0.55 |

`test-file` is the default preset rendered on initial page load (including without JavaScript).

Note on the illustrative prices:
- `0.006` per thousand tokens equals `$6` per million tokens (blended input/output stand-in for a capable cloud coding model).
- `0.0002` per thousand tokens equals `$0.20` per million tokens (rough electricity and amortised local hardware stand-in).
- Both are illustrative until measured against real bills and power draw.

### Slider bounds

Each slider shows one plain value beside its name, and a screen reader hears that same value. No unit is repeated in brackets.

| Field | `min` | `max` | `step` | Shown as |
| --- | ---: | ---: | ---: | --- |
| `jobSizeKTokens` | 10 | 500 | 10 | `100,000 tokens` |
| `cloudPricePerK` | 0.001 | 0.02 | 0.001 | not shown (USD per thousand tokens) |
| `localPricePerK` | 0 | 0.005 | 0.0001 | not shown (USD per thousand tokens) |
| `monitorCost` | 0 | 1.00 | 0.01 | `$0.05` |
| `takeoverRate` | 0 | 1 | 0.01 | `30%` |

Implementation note for `p1-q5`/`p1-q7`/`p1-q8`: Playwright's `fill("0.90")` rejects trailing zeros on `<input type="range" step="0.01">`. Either render the takeover slider with `min="0" max="100" step="1"` and divide by `100` when calling `logic.ts` (recommended, also avoids float drift), or pass `"0.9"` in `p1-q8`.

The three interactive sliders on the page (`p1-q7`) are:
1. Monitor cost per job (`monitorCost`)
2. Takeover rate (`takeoverRate`)
3. Job size (`jobSizeKTokens`)

`cloudPricePerK` and `localPricePerK` stay fixed per preset in the initial view (still typed with bounds in `data.ts` for unit tests and future expansion).

## Worked examples (typed for unit and rendered tests)

All expected values below are pre-computed from the formula, never computed by the code under test.

### Preset outputs

| Preset | `cloudCost` | `localCost` | `hybridCost` | `savings` | `breakEvenTakeover` (4 dp) | `breakEvenMonitor` | Verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `small-fix` | 0.12 | 0.004 | 0.062 | 0.058 | 0.6333 | 0.098 | `Local plus monitor is $0.06 cheaper` |
| `test-file` (default) | 0.60 | 0.02 | 0.25 | 0.35 | 0.8833 | 0.40 | `Local plus monitor is $0.35 cheaper` |
| `refactor` | 1.50 | 0.05 | 0.955 | 0.545 | 0.9133 | 0.625 | `Local plus monitor is $0.54 cheaper` |

### Unit test cases (`p1-q3`: `tests/escalation-calc.test.ts`)

| Case | Inputs (`cloud`, `local`, `monitor`, `takeover`) | Expected `hybridCost` | Expected `breakEvenTakeover` (4 dp) | Expected `breakEvenMonitor` | Verdict |
| --- | --- | ---: | ---: | ---: | --- |
| Worked default (matches KOC-76) | `0.60, 0.02, 0.05, 0.30` | `0.25` | `0.8833` | `0.40` | `Local plus monitor is $0.35 cheaper` |
| Zero takeovers | `0.60, 0.02, 0.05, 0` | `0.07` | `0.8833` | `0.58` | `Local plus monitor is $0.53 cheaper` |
| Every job escalates (`takeover = 1`) | `0.60, 0.02, 0.05, 1` | `0.67` | `0.8833` | `-0.02` | `Cloud only is $0.07 cheaper` |
| Expensive monitor loses | `0.60, 0.02, 0.65, 0.30` | `0.85` | `-0.1167` | `0.40` | `Cloud only is $0.25 cheaper` |
| Flip case (`p1-q8`: `takeover = 0.90`) | `0.60, 0.02, 0.05, 0.90` | `0.61` | `0.8833` | `0.04` | `Cloud only is $0.01 cheaper` |
| Exact break-even monitor | `0.60, 0.02, 0.40, 0.30` | `0.60` | `0.30` | `0.40` | `Both cost the same` |

### Rendered test flip (`p1-q8`: `tests/e2e/escalation-calc.spec.ts`)

Starting from the default `test-file` preset (`100,000 tokens`, monitor `$0.05`, takeover `30%`):
- Initial server-rendered verdict contains `Local plus monitor is $0.35 cheaper`.
- Moving the takeover slider from `30%` (`0.30`) to `90%` (`0.90`) changes `hybridCost` from `$0.25` to `$0.61` and flips the verdict text to `Cloud only is $0.01 cheaper`.

## Draft page copy (prose, for captain approval)

Checked against `VOICE.md`, `STYLE.md`, and the no-em-dash rule. Zero em dashes, en dashes, or spaced hyphens used as dashes. Australian spelling used where it appears (`visualisation`).

---

**Title (once, above the lead):** Escalation break-even calculator

**Lead:** Running a local AI model looks free until it gets stuck in a loop and needs a cloud model to bail it out. Move the sliders below to see when a local model plus a cheap monitor still beats sending the job straight to the cloud.

**Illustrative note (beside calculator):** All numbers below are illustrative until measured against real bills and local power draw.

**How the numbers work:**

I split every job into two prices. Sending it straight to the cloud costs the job size times the cloud token rate. Trying it locally first costs a small local rate, plus a cheap monitor (a fast, low-cost model that watches for loops or repeated failures), plus the cloud price whenever the monitor has to hand the job over.

That second path is cheaper only when the monitor cost and the takeover rate stay low enough. A monitor that flags every third job can still save real money. A monitor that flags nine out of ten jobs usually costs more than skipping local altogether, because you paid twice.

The default preset models a single test file at 100,000 tokens, a $0.05 monitor check, and a 30% takeover rate. At those illustrative rates, the hybrid path costs $0.25 instead of $0.60. Push the takeover rate up to 90% and the verdict flips to the cloud.

**What this calculator leaves out:**

Token bills are only part of the cost. It does not price your time waiting on a slower local run, the cost of hardware you already bought, or the privacy value of keeping a file on your own machine. Treat the verdict as a starting gut-check before you measure a real week of jobs.

---

## Visuals (approved on kickoff card)

Per `d:site-showcase-visuals` and the kickoff approval, the page ships with two visuals:

1. **Interactive calculator with live comparison bars (selected):**
   Three native range sliders (monitor cost, takeover rate, job size), preset selector buttons (`Small fix`, `Test file`, `Refactor`), the server-rendered boxed Alert verdict row, and two horizontal bars comparing **Cloud only** against **Local + monitor + takeovers** on the same dollar scale. No JavaScript required for the initial `test-file` state.

2. **Routing flow diagram (selected, generated artwork with matching day and night versions):**
   Per `d:site-diagrams-image-gen`, a clean generated diagram showing one job entering the local model, passing the cheap monitor check, and splitting into two paths: **Finishes locally** or **Escalates to cloud**. Matching light and dark variants generated before `p1-wire`, never hand-built HTML/CSS boxes.

Not selected for v1: static SVG break-even curve.

## Component picks (settled on KOC-127, `card-dbd51959-lab-component-catalogue`)

Standing direction `d:d-e8n52f` applies. The captain saved the component picks for this calculator on `KOC-127`, card `card-dbd51959-lab-component-catalogue`:

- **Sliders (`calc-slider`):** `A: Lab template range` (`template-range`): native HTML `<input type="range">` with explicit `<label for="...">`, keyboard navigation, zero extra JavaScript, matching `src/components/LabTemplate/Control.astro`.
- **Verdict (`calc-verdict`):** `B: shadcn Alert` (`shadcn-alert`): boxed alert container matching shadcn/ui's `Alert` pattern (`role="status"`, `aria-live="polite"`, `aria-atomic="true"`), rendered server-side in `src/components/EscalationCalc/Verdict.astro` and updated in place by the small client script.

Do not re-ask these component choices. Name both picks in the Qwen job briefs for `p1-q5`, `p1-q6`, and `p1-q7`.

## Qwen job map (unchanged from KOC-76, updated with KOC-127 picks)

| Job | Output file | Copy source | Component pick / note | Check command |
| --- | --- | --- | --- | --- |
| `p1-q1` data | `src/components/EscalationCalc/data.ts` | `src/components/LabTemplate/data.ts` | Exact presets and bounds above | `pnpm exec biome check src/components/EscalationCalc/data.ts && pnpm exec tsc --noEmit` |
| `p1-q2` logic | `src/components/EscalationCalc/logic.ts` | `src/components/LabTemplate/logic.ts` | Exact formulas above | `pnpm exec biome check src/components/EscalationCalc/logic.ts && pnpm exec tsc --noEmit` |
| `p1-q3` logic test | `tests/escalation-calc.test.ts` | `tests/lab-template.test.ts` | Typed worked cases above | `pnpm exec vitest run tests/escalation-calc.test.ts` |
| `p1-q4` data test | `tests/escalation-calc-data.test.ts` | `tests/lab-template.test.ts` | Preset bounds and positive cloud cost | `pnpm exec vitest run tests/escalation-calc-data.test.ts` |
| `p1-q5` slider control | `src/components/EscalationCalc/SliderControl.astro` | `src/components/LabTemplate/Control.astro` | `A: Lab template range` (KOC-127) | `pnpm exec astro check` |
| `p1-q6` verdict row | `src/components/EscalationCalc/Verdict.astro` | `src/components/LabTemplate/ReadoutRow.astro` | `B: shadcn Alert` (KOC-127) | `pnpm exec astro check` |
| `p1-q7` calculator component | `src/components/EscalationCalc/EscalationCalc.astro` | `src/components/LabTemplate/LabTemplate.astro` | Uses `A: Lab template range` and `B: shadcn Alert` (KOC-127) | `pnpm exec astro check` |
| `p1-q8` rendered test | `tests/e2e/escalation-calc.spec.ts` | `tests/e2e/lab-template.spec.ts` | Flip 30% to 90% (`"0.9"` if fraction step) | `DEV_PORT=4399 pnpm exec playwright test tests/e2e/escalation-calc.spec.ts` |
