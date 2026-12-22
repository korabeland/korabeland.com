import { expect, test } from "@playwright/test";

// Source: docs/lab/agent-fleet-day.md and src/components/AgentFleetDay/day.json (KOC-96).
const expectedRows = [
  {
    model: "you",
    label: "Frame goal and interview",
    lane: "You",
    time: "9:00 AM to 9:10 AM",
    handoff: "Handoff: claude",
    merged: "Not merged",
  },
  {
    model: "claude",
    label: "Plan and code",
    lane: "Claude Code",
    time: "9:10 AM to 9:25 AM",
    handoff: "Handoff: codex",
    merged: "Not merged",
  },
  {
    model: "codex",
    label: "Second look and build",
    lane: "Codex",
    time: "9:25 AM to 9:40 AM",
    handoff: "Handoff: gemini",
    merged: "Not merged",
  },
  {
    model: "gemini",
    label: "Docs and visuals",
    lane: "Gemini",
    time: "9:25 AM to 9:40 AM",
    handoff: "Handoff: you",
    merged: "Not merged",
  },
  {
    model: "qwen",
    label: "Small tests (local Mac)",
    lane: "Qwen (local Mac)",
    time: "9:30 AM to 9:40 AM",
    handoff: "Handoff: you",
    merged: "Not merged",
  },
  {
    model: "you",
    label: "Review and merge",
    lane: "You",
    time: "9:40 AM to 9:55 AM",
    handoff: "Handoff: merge",
    merged: "Merged",
  },
];

test("renders each agent fleet day job row with model data and no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const rows = page.locator("[data-agent-fleet-day-rows] .job-row");
  await expect(rows).toHaveCount(expectedRows.length);

  for (const [index, expected] of expectedRows.entries()) {
    const row = rows.nth(index);
    await expect(row).toHaveAttribute("data-model", expected.model);
    await expect(row.locator(".job-label")).toHaveText(expected.label);
    await expect(row.locator(".job-lane")).toHaveText(expected.lane);
    await expect(row.locator(".job-time")).toHaveText(expected.time);
    await expect(row.locator(".job-handoff")).toHaveText(expected.handoff);
    await expect(row.locator(".job-merged")).toHaveText(expected.merged);
    expect(await row.innerText()).not.toContain("—");
  }
});

// Source: KOC-97 ModelFilter.astro contract (MODEL_ORDER, MODEL_DISPLAY_NAMES, disabled static checkboxes).
const expectedFilters = [
  { model: "you", label: "You" },
  { model: "claude", label: "Claude Code" },
  { model: "codex", label: "Codex" },
  { model: "gemini", label: "Gemini" },
  { model: "qwen", label: "Qwen (local Mac)" },
];

test("renders static disabled model filter checkboxes in order with no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const filter = page.locator(
    "[data-agent-fleet-day-filter] [data-model-filter-root]",
  );
  await expect(filter).toBeVisible();
  await expect(filter.locator("legend")).toHaveText("Show model lanes");

  const options = filter.locator("label.model-option");
  await expect(options).toHaveCount(expectedFilters.length);

  for (const [index, expected] of expectedFilters.entries()) {
    const option = options.nth(index);
    const checkbox = option.locator('input[type="checkbox"]');
    await expect(checkbox).toHaveAttribute("data-model-filter", expected.model);
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toBeDisabled();
    await expect(option).toHaveText(expected.label);
  }

  expect(await filter.innerText()).not.toContain("—");
});

// Source: docs/lab/agent-fleet-day.md and KOC-98 DaySummary.astro contract.
test("renders agent fleet day summary counts and span with no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const summary = page.locator("[data-agent-fleet-day-summary] .day-summary");
  await expect(summary).toBeVisible();
  await expect(summary.locator("[data-total-events]")).toHaveText("6 events");
  await expect(summary.locator("[data-not-merged-count]")).toHaveText(
    "5 handoffs",
  );
  await expect(summary.locator("[data-merged-count]")).toHaveText("1 merge");
  await expect(summary.locator("[data-span]")).toHaveText(
    "9:00 AM to 9:55 AM, a 55-minute span",
  );
  expect(await summary.innerText()).not.toContain("—");
});
