import rawDay from "./day.json";

export const MODEL_ORDER = [
  "you",
  "claude",
  "codex",
  "gemini",
  "qwen",
] as const;

export type AgentFleetModel = (typeof MODEL_ORDER)[number];

export const MODEL_DISPLAY_NAMES: Record<AgentFleetModel, string> = {
  you: "You",
  claude: "Claude Code",
  codex: "Codex",
  gemini: "Gemini",
  qwen: "Qwen (local Mac)",
};

export const HANDOFF_ORDER = [
  "claude",
  "codex",
  "gemini",
  "you",
  "merge",
] as const;

export type HandoffTarget = (typeof HANDOFF_ORDER)[number];

export interface FleetEvent {
  label: string;
  model: AgentFleetModel;
  startMinute: number;
  endMinute: number;
  handoff: HandoffTarget;
  merged: boolean;
}

export interface FleetDayData {
  illustrative: boolean;
  note: string;
  events: readonly FleetEvent[];
}

export interface ModelLaneSummary {
  model: AgentFleetModel;
  displayName: string;
  eventCount: number;
  mergedCount: number;
}

export interface TimelineSummary {
  totalEvents: number;
  mergedCount: number;
  notMergedCount: number;
  earliestStartMinute: number;
  latestEndMinute: number;
  wallClockSpanMinutes: number;
  lanesByModel: Record<AgentFleetModel, ModelLaneSummary>;
  handoffs: Record<HandoffTarget, number>;
  events: FleetEvent[];
}

export const fleetDay = rawDay as FleetDayData;

export function formatMinute(minute: number): string {
  const normalized = ((Math.round(minute) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hour24 < 12 ? "AM" : "PM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function orderEvents(events: readonly FleetEvent[]): FleetEvent[] {
  return [...events].sort(
    (a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute,
  );
}

export function summarizeTimeline(
  events: readonly FleetEvent[],
): TimelineSummary {
  const orderedEvents = orderEvents(events);
  const lanesByModel = Object.fromEntries(
    MODEL_ORDER.map((model) => [
      model,
      {
        model,
        displayName: MODEL_DISPLAY_NAMES[model],
        eventCount: 0,
        mergedCount: 0,
      },
    ]),
  ) as Record<AgentFleetModel, ModelLaneSummary>;

  const handoffs = Object.fromEntries(
    HANDOFF_ORDER.map((target) => [target, 0]),
  ) as Record<HandoffTarget, number>;

  if (orderedEvents.length === 0) {
    return {
      totalEvents: 0,
      mergedCount: 0,
      notMergedCount: 0,
      earliestStartMinute: 0,
      latestEndMinute: 0,
      wallClockSpanMinutes: 0,
      lanesByModel,
      handoffs,
      events: [],
    };
  }

  let mergedCount = 0;
  let earliestStartMinute = orderedEvents[0].startMinute;
  let latestEndMinute = orderedEvents[0].endMinute;

  for (const event of orderedEvents) {
    if (event.merged) {
      mergedCount += 1;
    }
    if (event.startMinute < earliestStartMinute) {
      earliestStartMinute = event.startMinute;
    }
    if (event.endMinute > latestEndMinute) {
      latestEndMinute = event.endMinute;
    }
    const lane = lanesByModel[event.model];
    lane.eventCount += 1;
    if (event.merged) {
      lane.mergedCount += 1;
    }
    handoffs[event.handoff] += 1;
  }

  return {
    totalEvents: orderedEvents.length,
    mergedCount,
    notMergedCount: orderedEvents.length - mergedCount,
    earliestStartMinute,
    latestEndMinute,
    wallClockSpanMinutes: latestEndMinute - earliestStartMinute,
    lanesByModel,
    handoffs,
    events: orderedEvents,
  };
}
