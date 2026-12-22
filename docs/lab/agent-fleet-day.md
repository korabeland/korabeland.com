# A day in my agent fleet

Status: Story Brief, Concept A Day/Night diagram direction, and final copy approved by the captain. The page is built and listed on the lab index (the entry wording lives in `src/lib/lab-tools.ts`).

Route: `/lab/agent-fleet-day`
Dev preview: `/dev/agent-fleet-day-preview` (returns 404 in production)
Component folder: `src/components/AgentFleetDay/`
Data file: `src/components/AgentFleetDay/day.json` (clearly labelled illustrative walkthrough, not a real log)

## Story Brief (approved)

- **Reader starting point:** Someone evaluating AI fluency from first principles, with zero prior knowledge of coding agents.
- **Story angle:** Three basic subscriptions and no code degree (`three-subs`): explaining why someone from operations and customer experience pairs Claude Code (Anthropic), Codex (OpenAI), and Gemini (Google) on basic plans to catch errors before shipping.
- **Example choice:** A clearly labelled illustrative walkthrough showing one plain-English goal splitting across the three basic subscriptions (with a small Qwen local Mac note) and converging at human review and merge.
- **Visual approved:** Concept A (task fan-out), generated in matching Day and Night editorial line-art versions. Convert to responsive `<= 200 KB` variants when wiring `/lab/agent-fleet-day`.
- **Expert references:** Clean bottom section (`Who I am learning from`) with verified backgrounds and links for Felix Rieseberg, Addy Osmani, Matt Pocock, and Kun Chen. Research citations (Panickssery et al., NeurIPS 2024; Wang et al., 2024) sit in their own paragraph under `Why three basic subscriptions`.

## Typed counts (`src/components/AgentFleetDay/day.json`)

All expected values below come directly from `src/components/AgentFleetDay/day.json`. Downstream briefs quote these exact numbers.

### Top-level metadata

- `illustrative`: `true`
- `note`: `"Illustrative example: how one plain-English goal splits across three basic subscriptions (with a small Qwen local Mac note) before human review and merge."`

### Totals

| Metric | Value | Notes |
| --- | ---: | --- |
| `totalEvents` | 6 | Illustrative fan-out walkthrough (`9:00 AM` to `9:55 AM`) |
| `mergedCount` | 1 | Final step (`Review and merge`) |
| `notMergedCount` | 5 | Framing, planning/coding, second look/build, docs/visuals, and small tests |
| `earliestStartMinute` | 540 | `9:00 AM` |
| `latestEndMinute` | 595 | `9:55 AM` |
| `wallClockSpanMinutes` | 55 | `595 - 540` |

### By lane (`lanesByModel`)

| Lane (`model`) | Display name | Event count | Merged count |
| --- | --- | ---: | ---: |
| `you` | You | 2 | 1 |
| `claude` | Claude Code | 1 | 0 |
| `codex` | Codex | 1 | 0 |
| `gemini` | Gemini | 1 | 0 |
| `qwen` | Qwen (local Mac) | 1 | 0 |

### By handoff target (`handoffs`)

| Handoff target | Event count |
| --- | ---: |
| `claude` | 1 |
| `codex` | 1 |
| `gemini` | 0 |
| `you` | 3 |
| `merge` | 1 |

### Ordered events

| Step | Label | Lane (`model`) | Start | End | Handoff | Merged |
| ---: | --- | --- | ---: | ---: | --- | --- |
| 1 | `Frame goal and interview` | `you` | 540 (`9:00 AM`) | 550 (`9:10 AM`) | `claude` | `false` |
| 2 | `Plan and code` | `claude` | 550 (`9:10 AM`) | 565 (`9:25 AM`) | `codex` | `false` |
| 3 | `Second look and build` | `codex` | 565 (`9:25 AM`) | 580 (`9:40 AM`) | `you` | `false` |
| 4 | `Docs and visuals` | `gemini` | 565 (`9:25 AM`) | 580 (`9:40 AM`) | `you` | `false` |
| 5 | `Small tests (local Mac)` | `qwen` | 570 (`9:30 AM`) | 580 (`9:40 AM`) | `you` | `false` |
| 6 | `Review and merge` | `you` | 580 (`9:40 AM`) | 595 (`9:55 AM`) | `merge` | `true` |

## Approved page copy

Checked against `VOICE.md`, `STYLE.md`, `AUDIENCE.md`, cross-family Claude edit pass, `humanizer` v2.9.1, and four rounds of `human-review` inline edits. Zero em dashes, en dashes, or spaced hyphens used as dashes.

---

**Eyebrow:** lab · walkthrough

**Title:** A day in my agent fleet

**Lead:** My background is in operations and customer experience, not software engineering. I run a small team of AI agents across three basic subscriptions: framing goals in plain English, breaking work into small reviewable steps, and pairing model families to catch errors before anything ships.

**Diagram caption:** An illustrative view of how one plain-English goal splits across three basic subscriptions, then returns to me to review and merge (publish live).

**How I work with AI (for now)**

The hardest part of building with AI is rarely generating code. It is getting clear on the problem and what a good outcome looks like. Every piece of work starts with a structured interview: before an agent edits a file, it questions my assumptions, surfaces gaps, and helps me lock down a short plan. Clarifying intent early avoids expensive rework later.

Once a plan is drafted, I pass it to a second model family for review before building. Different models catch different failure modes, and spotting a bad assumption in a plan is far cheaper than unwinding a finished change.

When the agents finish, I review the outcome against the brief. Rather than auditing every line of syntax, I watch for concrete signals: a screenshot that looks wrong, an automated check failing twice, or an agent repeating the same step. When a run drifts, I pause it, step back to the broader goal, and redirect the prompt to diagnose the root cause before moving forward.

**Why three basic subscriptions**

Claude Code (Anthropic) has been my default tool for a long time because I know its strengths and habits. Even so, I keep basic subscriptions running across Claude, Codex (OpenAI), and Gemini (Google) to test how each platform evolves across coding, images, and video. Three entry-tier plans deliver stronger range per dollar than upgrading a single vendor, and they make cross-family review part of my default workflow.

Research backs that habit: at NeurIPS 2024, researchers showed that models can recognize and favor their own outputs over equal-quality alternatives ([Panickssery et al., 2024](https://arxiv.org/abs/2404.13076)), and combining multiple models has outperformed single top models on standard benchmarks ([Wang et al., 2024](https://arxiv.org/abs/2406.04692)).

**Tools I am trying**

I rely on harnesses built by experienced engineers rather than maintaining custom tooling from scratch. A harness is the software layer around a model that lets it open files and run commands; Claude Code is one example. Alongside it, I am testing [Infinitary](https://github.com/infinitary-labs/infinitary-apps), Kun Chen's open source app for coordinating agents across all three subscriptions. On my own Mac, I also run small experiments with [Qwen](https://github.com/QwenLM/Qwen3.8), an open model from Alibaba, through [Ollama](https://github.com/ollama/ollama), an open source local runtime, scoped to narrow tasks such as test files.

**What I take from it**

Directing agents effectively is becoming a core operating skill. Running small, repeatable experiments builds practical judgment I can apply across both personal projects and professional work. My recent prototypes and evaluations live in the [lab](/lab). Following builders who share how they work keeps my focus on problem framing, tradeoffs, and outcomes rather than low-level mechanics.

**Who I am learning from**

- [Felix Rieseberg](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) leads engineering at Anthropic (Claude.ai, Claude Code Desktop, and Claude Cowork), previously led desktop engineering at Slack, and co-maintains Electron. He writes about working with AI models more ambitiously and using outside checks instead of letting a model judge itself.
- [Addy Osmani](https://x.com/addyosmani/status/2133821323004760171) works on Claude Code at Anthropic after over 14 years leading Developer Experience for Chrome and AI at Google, and authored *Beyond Vibe Coding* and *Learning JavaScript Design Patterns*. He shares practical notes on testing and verifying what agents produce.
- [Matt Pocock](https://www.aihero.dev) created Total TypeScript and AI Hero, after serving on the XState core team and as a Developer Advocate at Vercel. He teaches structured coding workflows for AI agents, including open-source skills in [mattpocock/skills](https://github.com/mattpocock/skills).
- [Kun Chen](https://github.com/kunchenguid/firstmate) is a former Principal Engineer at Meta, Microsoft, and Atlassian, now the solo builder behind Infinitary and the open-source `firstmate` approach to coordinating multiple background agents.

---

## Downstream task map

- Dropped: `KOC-92` (real-log privacy guard) and `KOC-95` (privacy guard unit test), no longer needed for an illustrative walkthrough.
- Remaining tasks (`KOC-93`, `KOC-94`, `KOC-96` through `KOC-101`): build against the illustrative 6-event `src/components/AgentFleetDay/day.json`, Concept A Day/Night diagram artwork, and approved copy above.
