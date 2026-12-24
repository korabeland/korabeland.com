import { describe, expect, it } from "vitest";
import { formatCxStrategySpan } from "@/components/CxStrategyStory/data";

describe("formatCxStrategySpan: the public case study date range", () => {
  it("returns undefined when the project has no start date", () => {
    expect(formatCxStrategySpan(null)).toBeUndefined();
  });

  it("names the full month and year span for a day-precision start", () => {
    expect(formatCxStrategySpan("2026-04-01")).toBe("April to July 2026");
  });

  it("names the same span when the start is month precision only", () => {
    expect(formatCxStrategySpan("2026-01")).toBe("January to July 2026");
  });
});
