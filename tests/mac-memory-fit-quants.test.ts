import { describe, expect, it } from "vitest";
import { type Quant, quants } from "../src/components/MacMemoryFit/quants";

describe("quants", () => {
  it("exports five quantization schemes", () => {
    expect(quants).toHaveLength(5);
  });

  it("has the correct ids", () => {
    const ids = quants.map((q) => q.id);
    expect(ids).toEqual(["q4_k_m", "q5_k_m", "q6_k", "q8_0", "f16"]);
  });

  it("has the correct bits per weight values from docs/lab/will-it-fit.md", () => {
    const q4km = quants.find((q) => q.id === "q4_k_m");
    expect(q4km?.bitsPerWeight).toBe(4.85);

    const q5km = quants.find((q) => q.id === "q5_k_m");
    expect(q5km?.bitsPerWeight).toBe(5.7);

    const q6k = quants.find((q) => q.id === "q6_k");
    expect(q6k?.bitsPerWeight).toBe(6.56);

    const q80 = quants.find((q) => q.id === "q8_0");
    expect(q80?.bitsPerWeight).toBe(8.5);

    const f16 = quants.find((q) => q.id === "f16");
    expect(f16?.bitsPerWeight).toBe(16.0);
  });

  it("marks all values as approximate", () => {
    for (const q of quants) {
      expect(q.approximate).toBe(true);
    }
  });

  it("exports the Quant type", () => {
    const q: Quant = quants[0];
    expect(q.id).toBe("q4_k_m");
  });
});
