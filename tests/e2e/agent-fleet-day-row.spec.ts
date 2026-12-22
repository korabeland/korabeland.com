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
