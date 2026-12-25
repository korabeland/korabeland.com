import { describe, expect, it } from "vitest";
import {
  breakEvenMonitor,
  breakEvenTakeover,
  cloudCost,
  hybridCost,
  isHybridWinner,
  localCost,
  verdictText,
} from "../src/components/EscalationCalc/logic";

describe("Escalation break-even calculator", () => {
  describe("cloudCost", () => {
    it("computes cloud cost correctly for default preset", () => {
      expect(cloudCost(100, 0.006)).toBeCloseTo(0.6, 4);
    });

    it("returns zero when job size is zero", () => {
      expect(cloudCost(0, 0.006)).toBe(0);
    });

    it("scales linearly with job size", () => {
      expect(cloudCost(200, 0.006)).toBeCloseTo(1.2, 4);
    });
  });

  describe("localCost", () => {
    it("computes local cost correctly for default preset", () => {
      expect(localCost(100, 0.0002)).toBeCloseTo(0.02, 4);
    });

    it("returns zero when job size is zero", () => {
      expect(localCost(0, 0.0002)).toBe(0);
    });

    it("scales linearly with job size", () => {
      expect(localCost(500, 0.0002)).toBeCloseTo(0.1, 4);
    });
  });

  describe("hybridCost", () => {
    it("computes hybrid cost correctly for default preset", () => {
      // jobSizeKTokens=100, cloudPricePerK=0.006, localPricePerK=0.0002, monitorCost=0.05, takeoverRate=0.30
      expect(hybridCost(100, 0.006, 0.0002, 0.05, 0.3)).toBeCloseTo(0.25, 4);
    });

    it("equals local cost when takeover rate is zero", () => {
      // With takeoverRate=0: hybrid = local + monitor*1
      const jobSizeKTokens = 100;
      const cloudPricePerK = 0.006;
      const localPricePerK = 0.0002;
      const monitorCost = 0.05;
      const takeoverRate = 0;

      const hybrid = hybridCost(
        jobSizeKTokens,
        cloudPricePerK,
        localPricePerK,
        monitorCost,
        takeoverRate,
      );
      const local = localCost(jobSizeKTokens, localPricePerK);

      expect(hybrid).toBeCloseTo(local + monitorCost, 4);
    });

    it("equals cloud cost plus monitor when takeover rate is one", () => {
      // With takeoverRate=1: hybrid = local + monitor + 1*cloud
      const jobSizeKTokens = 100;
      const cloudPricePerK = 0.006;
      const localPricePerK = 0.0002;
      const monitorCost = 0.05;
      const takeoverRate = 1;

      const hybrid = hybridCost(
        jobSizeKTokens,
        cloudPricePerK,
        localPricePerK,
        monitorCost,
        takeoverRate,
      );
      // Expected: 0.02 + 0.05 + 0.6 = 0.67
      expect(hybrid).toBeCloseTo(0.67, 4);
    });

    it("handles monitor cost so large that hybrid loses to cloud", () => {
      // Use a very high monitor cost to ensure hybrid > cloud
      const jobSizeKTokens = 100;
      const cloudPricePerK = 0.006;
      const localPricePerK = 0.0002;
      const monitorCost = 1.0; // $1 per takeover check
      const takeoverRate = 0.3;

      const hybrid = hybridCost(
        jobSizeKTokens,
        cloudPricePerK,
        localPricePerK,
        monitorCost,
        takeoverRate,
      );
      const cloud = cloudCost(jobSizeKTokens, cloudPricePerK);

      expect(hybrid).toBeGreaterThan(cloud);
    });
  });

  describe("breakEvenTakeover", () => {
    it("computes break-even takeover rate correctly for default preset", () => {
      // jobSizeKTokens=100, cloudPricePerK=0.006, localPricePerK=0.0002, monitorCost=0.05
      expect(breakEvenTakeover(100, 0.006, 0.0002, 0.05)).toBeCloseTo(
        0.8833,
        4,
      );
    });

    it("returns zero when cloud cost is zero", () => {
      expect(breakEvenTakeover(100, 0, 0.0002, 0.05)).toBe(0);
    });

    it("returns negative when local cost exceeds cloud cost", () => {
      // When local is more expensive than cloud, break-even can be negative
      const result = breakEvenTakeover(100, 0.006, 0.01, 0.05);
      expect(result).toBeLessThan(0);
    });
  });

  describe("breakEvenMonitor", () => {
    it("computes break-even monitor cost correctly for default preset", () => {
      // jobSizeKTokens=100, cloudPricePerK=0.006, localPricePerK=0.0002, takeoverRate=0.30
      const result = breakEvenMonitor(100, 0.006, 0.0002, 0.3);
      expect(result).toBeGreaterThan(0);
    });

    it("returns negative local cost when cloud cost is zero", () => {
      // When cloud cost is 0: breakEvenMonitor = 0 - local - 0.3*0 = -local
      expect(breakEvenMonitor(100, 0, 0.0002, 0.3)).toBeCloseTo(-0.02, 4);
    });

    it("decreases as takeover rate increases", () => {
      // Higher takeover rate means more cloud cost in hybrid, so less room for monitor cost
      const lowTakeover = breakEvenMonitor(100, 0.006, 0.0002, 0.1);
      const highTakeover = breakEvenMonitor(100, 0.006, 0.0002, 0.9);

      expect(highTakeover).toBeLessThan(lowTakeover);
    });
  });

  describe("isHybridWinner", () => {
    it("treats the exact break-even tie at $0.40 monitor as a hybrid win despite float rounding", () => {
      const cloud = cloudCost(100, 0.006);
      const hybrid = hybridCost(100, 0.006, 0.0002, 0.4, 0.3);
      expect(cloud).toBe(0.6);
      expect(hybrid).toBeGreaterThan(cloud);
      expect(isHybridWinner(hybrid, cloud)).toBe(true);
    });

    it("returns false when cloud genuinely costs less than hybrid", () => {
      const cloud = cloudCost(100, 0.006);
      const hybrid = hybridCost(100, 0.006, 0.0002, 0.41, 0.3);
      expect(isHybridWinner(hybrid, cloud)).toBe(false);
    });
  });

  // Source: the owner's request for a plain result whose amount matches the prices shown.
  describe("verdictText", () => {
    it("gives the gap between the two prices as they are shown", () => {
      // 10,000 tokens, monitor $0.12, takeover 55%: shown as $0.06 and $0.15, but
      // the unrounded gap of $0.095 would read as $0.10.
      const cloud = cloudCost(10, 0.006);
      const hybrid = hybridCost(10, 0.006, 0.0002, 0.12, 0.55);
      expect(verdictText(hybrid, cloud)).toBe("Cloud only is $0.09 cheaper");
    });

    it("calls a gap too small to show a tie, in the words and the colors", () => {
      // Takeover 89%: hybrid is $0.604 against $0.600, and both show as $0.60.
      const cloud = cloudCost(100, 0.006);
      const hybrid = hybridCost(100, 0.006, 0.0002, 0.05, 0.89);
      expect(verdictText(hybrid, cloud)).toBe("Both cost the same");
      expect(isHybridWinner(hybrid, cloud)).toBe(true);
    });
  });
});
