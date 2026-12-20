import { describe, expect, it } from "vitest";
import { budgetVerdict } from "../src/components/LabTemplate/logic";

describe("job budget demo", () => {
  it("reports a job within the budget", () => {
    expect(budgetVerdict(4)).toEqual("Within the $5 budget");
  });
  it("reports a job over the budget", () => {
    expect(budgetVerdict(6)).toEqual("Over the $5 budget");
  });
  it("includes the budget boundary", () => {
    expect(budgetVerdict(5)).toEqual("Within the $5 budget");
  });
});
