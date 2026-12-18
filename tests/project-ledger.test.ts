import { describe, expect, it } from "vitest";
import { splitOutcomeHighlight } from "@/components/ProjectLedger/format-outcome";

// Source: KOC-12 approved plan (part 1: results-in-lists) and KOC-13 copy approval.
describe("splitOutcomeHighlight", () => {
  it("extracts leading numbers and qualifiers from published project outcomes", () => {
    expect(
      splitOutcomeHighlight(
        "Less than 1% of call effort on the lowest tier, down from about 30%.",
      ),
    ).toEqual({
      metric: "Less than 1%",
      rest: "of call effort on the lowest tier, down from about 30%.",
    });

    expect(
      splitOutcomeHighlight(
        "About 600k leads in the dataset; handed to IT unlaunched.",
      ),
    ).toEqual({
      metric: "About 600k",
      rest: "leads in the dataset; handed to IT unlaunched.",
    });

    expect(
      splitOutcomeHighlight("57 staff across 17 functions; strategy approved."),
    ).toEqual({
      metric: "57",
      rest: "staff across 17 functions; strategy approved.",
    });

    expect(
      splitOutcomeHighlight("88% positive on rated chatbot chats."),
    ).toEqual({
      metric: "88%",
      rest: "positive on rated chatbot chats.",
    });

    expect(
      splitOutcomeHighlight("$0 in model API fees per local run."),
    ).toEqual({
      metric: "$0",
      rest: "in model API fees per local run.",
    });

    expect(
      splitOutcomeHighlight(
        "About 12 custom automations built on the open-source base.",
      ),
    ).toEqual({
      metric: "About 12",
      rest: "custom automations built on the open-source base.",
    });
  });

  it("leaves nonnumeric outcomes unhighlighted instead of forcing a metric", () => {
    expect(
      splitOutcomeHighlight(
        "Shipped with a randomised holdout to measure uplift.",
      ),
    ).toEqual({
      metric: null,
      rest: "Shipped with a randomised holdout to measure uplift.",
    });
  });

  it("does not split ordinal prefixes or empty strings", () => {
    expect(splitOutcomeHighlight("1st pilot shipped.")).toEqual({
      metric: null,
      rest: "1st pilot shipped.",
    });
    expect(splitOutcomeHighlight("   ")).toEqual({
      metric: null,
      rest: "",
    });
  });
});
