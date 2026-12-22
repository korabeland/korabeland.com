import { expect, test } from "@playwright/test";

// Source: docs/lab/agent-fleet-day.md and src/components/AgentFleetDay/day.json (KOC-96).
const expectedRows = [
  {
    model: "you",
    label: "Frame goal and interview",
    lane: "You",
    time: "9:00 AM to 9:10 AM",
    handoff: "Handoff: Claude Code",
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
  {
    model: "claude",
    label: "Plan and code",
    lane: "Claude Code",
    time: "9:10 AM to 9:25 AM",
    handoff: "Handoff: Codex",
    merged: "Not merged",
  },
  {
    model: "codex",
    label: "Second look and build",
    lane: "Codex",
    time: "9:25 AM to 9:40 AM",
    handoff: "Handoff: You",
    merged: "Not merged",
  },
  {
    model: "gemini",
    label: "Docs and visuals",
    lane: "Gemini",
    time: "9:25 AM to 9:40 AM",
    handoff: "Handoff: You",
    merged: "Not merged",
  },
  {
    model: "qwen",
    label: "Small tests (local Mac)",
    lane: "Qwen (local Mac)",
    time: "9:30 AM to 9:40 AM",
    handoff: "Handoff: You",
    merged: "Not merged",
  },
];

test("renders each agent fleet day job row with model data and no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  // The approved page title in docs/lab/agent-fleet-day.md.
  await expect(page.locator("[data-fleet-day-root] h2")).toHaveText(
    "A day in my agent fleet",
  );
  const rows = page.locator("[data-fleet-day-timeline] .job-row");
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

// Source: KOC-97 ModelFilter.astro contract (MODEL_ORDER, MODEL_DISPLAY_NAMES; AgentFleetDay.astro enables them).
const expectedFilters = [
  { model: "you", label: "You" },
  { model: "claude", label: "Claude Code" },
  { model: "codex", label: "Codex" },
  { model: "gemini", label: "Gemini" },
  { model: "qwen", label: "Qwen (local Mac)" },
];

test("renders ticked, usable model filter checkboxes in order with no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const filter = page.locator("[data-model-filter-root]");
  await expect(filter).toBeVisible();
  await expect(filter.locator("legend")).toHaveText("Show model lanes");

  const options = filter.locator("label.model-option");
  await expect(options).toHaveCount(expectedFilters.length);

  for (const [index, expected] of expectedFilters.entries()) {
    const option = options.nth(index);
    const checkbox = option.locator('input[type="checkbox"]');
    await expect(checkbox).toHaveAttribute("data-model-filter", expected.model);
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toBeEnabled();
    await expect(option).toHaveText(expected.label);
  }

  expect(await filter.innerText()).not.toContain("—");
});

// Source: docs/lab/agent-fleet-day.md and KOC-98 DaySummary.astro contract.
test("renders agent fleet day summary counts and span with no em dashes", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const summary = page.locator(".day-summary");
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

// Source: KOC-76 plan, project 2: hiding a lane removes its jobs.
test("unticking a model hides its lane and ticking it brings it back", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const claude = page.getByRole("checkbox", { name: "Claude Code" });
  const claudeLane = page.locator('[data-lane="claude"]');
  const codexLane = page.locator('[data-lane="codex"]');

  await claude.press("Space");
  await expect(claudeLane).toBeHidden();
  await expect(codexLane).toBeVisible();

  await claude.press("Space");
  await expect(claudeLane).toBeVisible();
});

// Source: KOC-76 plan, project 2: a timeline with handoff and merge markers.
// Plan and code runs 9:10 to 9:25 on a day that runs 9:00 to 9:55.
test("draws each job at its time, ending in a handoff or merge marker", async ({
  page,
}) => {
  await page.goto("/dev/agent-fleet-day-preview");
  const claude = page.locator('[data-lane="claude"]');
  const track = await claude.locator(".lane-track").boundingBox();
  const bar = await claude.locator(".lane-bar").boundingBox();
  if (!track || !bar) throw new Error("the Claude Code bar is not drawn");

  expect((bar.x - track.x) / track.width).toBeCloseTo(10 / 55, 2);
  expect(bar.width / track.width).toBeCloseTo(15 / 55, 2);
  await expect(claude.locator('[data-marker="handoff"]')).toBeVisible();
  await expect(
    page.locator('[data-lane="you"] .lane-bar').last().locator("[data-marker]"),
  ).toHaveAttribute("data-marker", "merge");
});

// Source: Devin Review on PR #182: the drawing and the focus ring must survive
// forced colors (Windows high contrast).
test("keeps bars, markers and filter focus visible in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/dev/agent-fleet-day-preview");
  const claude = page.locator('[data-lane="claude"]');
  const paint = (selector: string) =>
    claude
      .locator(selector)
      .evaluate((node) => getComputedStyle(node).backgroundColor);

  const track = await paint(".lane-track");
  expect(await paint(".lane-bar")).not.toBe(track);
  expect(await paint(".marker")).not.toBe(track);
  const merge = page.locator('.lane-bar [data-marker="merge"]');
  expect(
    await merge.evaluate((node) => getComputedStyle(node).backgroundColor),
  ).not.toBe(track);

  await page.getByRole("checkbox", { name: "You" }).focus();
  await page.keyboard.press("Tab");
  const focused = page.getByRole("checkbox", { name: "Claude Code" });
  await expect(focused).toBeFocused();
  await expect(focused).toHaveCSS("outline-style", "solid");
});

// Source: Devin Review on PR #185: the page's own links need a focus ring in
// forced colors, which drops the box-shadow one.
test("keeps link focus visible on the page in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/lab/agent-fleet-day");
  for (const link of [
    page.locator(".back-link"),
    page.locator(".tool-prose").getByRole("link", { name: "Felix Rieseberg" }),
  ]) {
    await link.focus();
    await expect(link).toHaveCSS("outline-style", "solid");
  }
});
