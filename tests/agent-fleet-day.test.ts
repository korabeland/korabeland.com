import { describe, expect, it } from "vitest";
import {
  type AgentFleetModel,
  type FleetEvent,
  fleetDay,
  formatMinute,
  HANDOFF_ORDER,
  type HandoffTarget,
  MODEL_DISPLAY_NAMES,
  MODEL_ORDER,
  type ModelLaneSummary,
  orderEvents,
  summarizeTimeline,
} from "../src/components/AgentFleetDay/timeline";

// Source: docs/lab/agent-fleet-day.md and src/components/AgentFleetDay/day.json (PR #165).
describe("agent fleet day timeline", () => {
  it("matches the illustrative day metadata and totals", () => {
    expect(fleetDay.illustrative).toBe(true);
    expect(fleetDay.note).toBe(
      "Illustrative example: how one plain-English goal splits across three basic subscriptions (with a small Qwen local Mac note) before human review and merge.",
    );

    const summary = summarizeTimeline(fleetDay.events);
    expect(summary.totalEvents).toBe(6);
    expect(summary.mergedCount).toBe(1);
    expect(summary.notMergedCount).toBe(5);
    expect(summary.earliestStartMinute).toBe(540);
    expect(summary.latestEndMinute).toBe(595);
    expect(summary.wallClockSpanMinutes).toBe(55);
  });

  it("summarizes event and merged counts by model lane", () => {
    const summary = summarizeTimeline(fleetDay.events);
    const expectedLanes: Record<AgentFleetModel, ModelLaneSummary> = {
      you: {
        model: "you",
        displayName: MODEL_DISPLAY_NAMES.you,
        eventCount: 2,
        mergedCount: 1,
      },
      claude: {
        model: "claude",
        displayName: MODEL_DISPLAY_NAMES.claude,
        eventCount: 1,
        mergedCount: 0,
      },
      codex: {
        model: "codex",
        displayName: MODEL_DISPLAY_NAMES.codex,
        eventCount: 1,
        mergedCount: 0,
      },
      gemini: {
        model: "gemini",
        displayName: MODEL_DISPLAY_NAMES.gemini,
        eventCount: 1,
        mergedCount: 0,
      },
      qwen: {
        model: "qwen",
        displayName: MODEL_DISPLAY_NAMES.qwen,
        eventCount: 1,
        mergedCount: 0,
      },
    };
    expect(Object.keys(summary.lanesByModel)).toEqual([...MODEL_ORDER]);
    expect(summary.lanesByModel).toEqual(expectedLanes);
  });

  it("counts handoff targets matching the approved walkthrough", () => {
    const summary = summarizeTimeline(fleetDay.events);
    const expectedHandoffs: Record<HandoffTarget, number> = {
      claude: 1,
      codex: 1,
      gemini: 1,
      you: 2,
      merge: 1,
    };
    expect(Object.keys(summary.handoffs)).toEqual([...HANDOFF_ORDER]);
    expect(summary.handoffs).toEqual(expectedHandoffs);
  });

  it("orders events by start time, then end time, preserving equal-range order", () => {
    const reversed = [...fleetDay.events].reverse();
    const sorted = orderEvents(reversed);
    expect(sorted.map((event) => event.label)).toEqual([
      "Frame goal and interview",
      "Plan and code",
      "Docs and visuals",
      "Second look and build",
      "Small tests (local Mac)",
      "Review and merge",
    ]);

    const tieInput: FleetEvent[] = [
      fleetDay.events[2],
      fleetDay.events[3],
      fleetDay.events[0],
    ];
    expect(orderEvents(tieInput).map((event) => event.label)).toEqual([
      "Frame goal and interview",
      "Second look and build",
      "Docs and visuals",
    ]);
  });

  it("formats minutes from midnight as 12-hour clock labels", () => {
    expect(formatMinute(540)).toBe("9:00 AM");
    expect(formatMinute(550)).toBe("9:10 AM");
    expect(formatMinute(565)).toBe("9:25 AM");
    expect(formatMinute(570)).toBe("9:30 AM");
    expect(formatMinute(580)).toBe("9:40 AM");
    expect(formatMinute(595)).toBe("9:55 AM");
    expect(formatMinute(0)).toBe("12:00 AM");
    expect(formatMinute(720)).toBe("12:00 PM");
    expect(formatMinute(785)).toBe("1:05 PM");
  });

  it("returns zeroed counts and spans for an empty event list", () => {
    const summary = summarizeTimeline([]);
    expect(summary.totalEvents).toBe(0);
    expect(summary.mergedCount).toBe(0);
    expect(summary.notMergedCount).toBe(0);
    expect(summary.earliestStartMinute).toBe(0);
    expect(summary.latestEndMinute).toBe(0);
    expect(summary.wallClockSpanMinutes).toBe(0);
    expect(summary.events).toEqual([]);
    for (const model of MODEL_ORDER) {
      expect(summary.lanesByModel[model].eventCount).toBe(0);
      expect(summary.lanesByModel[model].mergedCount).toBe(0);
    }
    for (const target of HANDOFF_ORDER) {
      expect(summary.handoffs[target]).toBe(0);
    }
  });
});
