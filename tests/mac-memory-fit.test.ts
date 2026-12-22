import { describe, expect, it } from "vitest";
import {
  type FitStatus,
  fitStatus,
  headroomGb,
  kvCacheGb,
  reserveGb,
  totalGb,
  weightsGb,
} from "../src/components/MacMemoryFit/memory";

// Worked cases from docs/lab/will-it-fit.md Section 4. Expected values are
// typed by hand from the table; functions return unrounded numbers and only
// display rounds to 1 decimal place, so assertions use toBeCloseTo.

describe("reserveGb", () => {
  it("reserves a quarter of RAM on a Mac, floored at 4 GB", () => {
    expect(reserveGb("mac", 48)).toBeCloseTo(12.0);
    expect(reserveGb("mac", 16)).toBeCloseTo(4.0);
    expect(reserveGb("mac", 8)).toBeCloseTo(4.0);
  });

  it("clamps GPU reserve between 1 and 2.5 GB at 8% of VRAM", () => {
    expect(reserveGb("gpu", 24)).toBeCloseTo(1.92);
    expect(reserveGb("gpu", 8)).toBeCloseTo(1.0);
    expect(reserveGb("gpu", 64)).toBeCloseTo(2.5);
  });

  it("clamps CPU reserve between 4 and 10 GB at 25% of RAM", () => {
    expect(reserveGb("cpu", 8)).toBeCloseTo(4.0);
    expect(reserveGb("cpu", 32)).toBeCloseTo(8.0);
    expect(reserveGb("cpu", 64)).toBeCloseTo(10.0);
  });
});

describe("weightsGb", () => {
  it("computes weight size from parameter count and bits per weight", () => {
    // Qwen 4 35B A3B at 4-bit: (35 * 4.85) / 8 is not the catalog figure;
    // the catalog stores approximate weights directly. Check the formula on
    // a round case instead.
    expect(weightsGb(8, 8)).toBeCloseTo(8.0);
    expect(weightsGb(35, 4.85)).toBeCloseTo(21.21875);
  });
});

describe("kvCacheGb", () => {
  it("returns 0 when context tokens are 0", () => {
    expect(kvCacheGb(64, 8, 128, 0)).toBeCloseTo(0.0);
  });

  it("computes the FP16 full-attention cache size", () => {
    // (2 * layers * kvHeads * headDim * 2 * contextTokens) / 1e9
    expect(kvCacheGb(64, 8, 128, 1024)).toBeCloseTo(0.268435456);
  });
});

describe("totalGb and headroomGb", () => {
  it("sums reserve, weights and cache", () => {
    expect(totalGb(12.0, 21.0, 2.2)).toBeCloseTo(35.2);
  });

  it("computes headroom as device memory minus total", () => {
    expect(headroomGb(48, 35.2)).toBeCloseTo(12.8);
    expect(headroomGb(48, 48.0)).toBeCloseTo(0.0);
    expect(headroomGb(16, 27.2)).toBeCloseTo(-11.2);
  });
});

describe("fitStatus", () => {
  it("returns Comfortable when headroom is at least 12% of device memory", () => {
    expect(fitStatus(12.8, 48)).toBe("Comfortable");
    expect(fitStatus(5.76, 48)).toBe("Comfortable");
  });

  it("returns Tight when headroom is between 0 and 12%", () => {
    expect(fitStatus(0.0, 48)).toBe("Tight");
    expect(fitStatus(5.0, 48)).toBe("Tight");
  });

  it("returns Won't fit when headroom is negative", () => {
    expect(fitStatus(-11.2, 16)).toBe("Won't fit");
  });

  it("exports the FitStatus type", () => {
    const status: FitStatus = "Tight";
    expect(status).toBe("Tight");
  });
});

describe("worked cases from docs/lab/will-it-fit.md Section 4", () => {
  it("Default 48 GB Mac with qwen4_35b is Comfortable", () => {
    const reserve = reserveGb("mac", 48);
    const weights = 21.0;
    const cache = 2.2;
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(48, total);

    expect(reserve).toBeCloseTo(12.0);
    expect(weights).toBeCloseTo(21.0);
    expect(cache).toBeCloseTo(2.2);
    expect(total).toBeCloseTo(35.2);
    expect(headroom).toBeCloseTo(12.8);
    expect(fitStatus(headroom, 48)).toBe("Comfortable");
  });

  it("16 GB Mac small chat with qwen9b is Comfortable", () => {
    const reserve = reserveGb("mac", 16);
    const weights = 5.8;
    const cache = 1.2;
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(16, total);

    expect(reserve).toBeCloseTo(4.0);
    expect(weights).toBeCloseTo(5.8);
    expect(cache).toBeCloseTo(1.2);
    expect(total).toBeCloseTo(11.0);
    expect(headroom).toBeCloseTo(5.0);
    expect(fitStatus(headroom, 16)).toBe("Comfortable");
  });

  it("8 GB Mac voice win with parakeet is Comfortable", () => {
    const reserve = reserveGb("mac", 8);
    const weights = 2.0;
    const cache = 0.4;
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(8, total);

    expect(reserve).toBeCloseTo(4.0);
    expect(weights).toBeCloseTo(2.0);
    expect(cache).toBeCloseTo(0.4);
    expect(total).toBeCloseTo(6.4);
    expect(headroom).toBeCloseTo(1.6);
    expect(fitStatus(headroom, 8)).toBe("Comfortable");
  });

  it("48 GB Mac overflow with gemma31b is Tight", () => {
    const reserve = reserveGb("mac", 48);
    const weights = 33.0;
    const cache = 3.0;
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(48, total);

    expect(reserve).toBeCloseTo(12.0);
    expect(weights).toBeCloseTo(33.0);
    expect(cache).toBeCloseTo(3.0);
    expect(total).toBeCloseTo(48.0);
    expect(headroom).toBeCloseTo(0.0);
    expect(fitStatus(headroom, 48)).toBe("Tight");
  });

  it("16 GB Mac overflow with qwen4_35b is Won't fit", () => {
    const reserve = reserveGb("mac", 16);
    const weights = 21.0;
    const cache = 2.2;
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(16, total);

    expect(reserve).toBeCloseTo(4.0);
    expect(weights).toBeCloseTo(21.0);
    expect(cache).toBeCloseTo(2.2);
    expect(total).toBeCloseTo(27.2);
    expect(headroom).toBeCloseTo(-11.2);
    expect(fitStatus(headroom, 16)).toBe("Won't fit");
  });

  it("Zero context cache on gpu with qwen38_28b is Comfortable", () => {
    const reserve = reserveGb("gpu", 24);
    const weights = 17.5;
    const cache = kvCacheGb(64, 8, 128, 0);
    const total = totalGb(reserve, weights, cache);
    const headroom = headroomGb(24, total);

    expect(reserve).toBeCloseTo(1.92);
    expect(weights).toBeCloseTo(17.5);
    expect(cache).toBeCloseTo(0.0);
    expect(total).toBeCloseTo(19.42);
    expect(headroom).toBeCloseTo(4.58);
    expect(fitStatus(headroom, 24)).toBe("Comfortable");
  });
});
