import { describe, expect, it } from "vitest";
import {
  defaultPresetId,
  presets,
  sliderBounds,
} from "../src/components/EscalationCalc/data";

describe("Escalation break-even calculator data", () => {
  describe("presets", () => {
    it("has three presets", () => {
      expect(presets).toHaveLength(3);
    });

    it("each preset has a unique id", () => {
      const ids = presets.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("each preset has non-empty label", () => {
      for (const preset of presets) {
        expect(preset.label.length).toBeGreaterThan(0);
      }
    });

    it("defaultPresetId matches one of the preset ids", () => {
      const ids = presets.map((p) => p.id);
      expect(ids).toContain(defaultPresetId);
    });

    it("each preset produces positive cloud cost", () => {
      for (const preset of presets) {
        const cloudCost = preset.jobSizeKTokens * preset.cloudPricePerK;
        expect(cloudCost).toBeGreaterThan(0);
      }
    });

    it("each preset's jobSizeKTokens is within slider bounds", () => {
      for (const preset of presets) {
        expect(preset.jobSizeKTokens).toBeGreaterThanOrEqual(
          sliderBounds.jobSizeKTokens.min,
        );
        expect(preset.jobSizeKTokens).toBeLessThanOrEqual(
          sliderBounds.jobSizeKTokens.max,
        );
      }
    });

    it("each preset's cloudPricePerK is within slider bounds", () => {
      for (const preset of presets) {
        expect(preset.cloudPricePerK).toBeGreaterThanOrEqual(
          sliderBounds.cloudPricePerK.min,
        );
        expect(preset.cloudPricePerK).toBeLessThanOrEqual(
          sliderBounds.cloudPricePerK.max,
        );
      }
    });

    it("each preset's localPricePerK is within slider bounds", () => {
      for (const preset of presets) {
        expect(preset.localPricePerK).toBeGreaterThanOrEqual(
          sliderBounds.localPricePerK.min,
        );
        expect(preset.localPricePerK).toBeLessThanOrEqual(
          sliderBounds.localPricePerK.max,
        );
      }
    });

    it("each preset's monitorCost is within slider bounds", () => {
      for (const preset of presets) {
        expect(preset.monitorCost).toBeGreaterThanOrEqual(
          sliderBounds.monitorCost.min,
        );
        expect(preset.monitorCost).toBeLessThanOrEqual(
          sliderBounds.monitorCost.max,
        );
      }
    });

    it("each preset's takeoverRate is within slider bounds", () => {
      for (const preset of presets) {
        expect(preset.takeoverRate).toBeGreaterThanOrEqual(
          sliderBounds.takeoverRate.min,
        );
        expect(preset.takeoverRate).toBeLessThanOrEqual(
          sliderBounds.takeoverRate.max,
        );
      }
    });

    it("small-fix preset has expected values", () => {
      const smallFix = presets.find((p) => p.id === "small-fix");
      expect(smallFix).toBeDefined();
      expect(smallFix?.jobSizeKTokens).toBe(20);
      expect(smallFix?.cloudPricePerK).toBe(0.006);
      expect(smallFix?.localPricePerK).toBe(0.0002);
      expect(smallFix?.monitorCost).toBe(0.04);
      expect(smallFix?.takeoverRate).toBe(0.15);
    });

    it("test-file preset has expected values", () => {
      const testFile = presets.find((p) => p.id === "test-file");
      expect(testFile).toBeDefined();
      expect(testFile?.jobSizeKTokens).toBe(100);
      expect(testFile?.cloudPricePerK).toBe(0.006);
      expect(testFile?.localPricePerK).toBe(0.0002);
      expect(testFile?.monitorCost).toBe(0.05);
      expect(testFile?.takeoverRate).toBe(0.3);
    });

    it("refactor preset has expected values", () => {
      const refactor = presets.find((p) => p.id === "refactor");
      expect(refactor).toBeDefined();
      expect(refactor?.jobSizeKTokens).toBe(250);
      expect(refactor?.cloudPricePerK).toBe(0.006);
      expect(refactor?.localPricePerK).toBe(0.0002);
      expect(refactor?.monitorCost).toBe(0.08);
      expect(refactor?.takeoverRate).toBe(0.55);
    });
  });

  describe("sliderBounds", () => {
    it("jobSizeKTokens bounds are sensible", () => {
      expect(sliderBounds.jobSizeKTokens.min).toBe(10);
      expect(sliderBounds.jobSizeKTokens.max).toBe(500);
      expect(sliderBounds.jobSizeKTokens.step).toBe(10);
    });

    it("cloudPricePerK bounds are sensible", () => {
      expect(sliderBounds.cloudPricePerK.min).toBe(0.001);
      expect(sliderBounds.cloudPricePerK.max).toBe(0.02);
      expect(sliderBounds.cloudPricePerK.step).toBe(0.001);
    });

    it("localPricePerK bounds are sensible", () => {
      expect(sliderBounds.localPricePerK.min).toBe(0);
      expect(sliderBounds.localPricePerK.max).toBe(0.005);
      expect(sliderBounds.localPricePerK.step).toBe(0.0001);
    });

    it("monitorCost bounds are sensible", () => {
      expect(sliderBounds.monitorCost.min).toBe(0);
      expect(sliderBounds.monitorCost.max).toBe(1);
      expect(sliderBounds.monitorCost.step).toBe(0.01);
    });

    it("takeoverRate bounds are sensible", () => {
      expect(sliderBounds.takeoverRate.min).toBe(0);
      expect(sliderBounds.takeoverRate.max).toBe(1);
      expect(sliderBounds.takeoverRate.step).toBe(0.01);
    });

    it("all min values are less than max values", () => {
      for (const key of Object.keys(sliderBounds) as Array<
        keyof typeof sliderBounds
      >) {
        const bounds = sliderBounds[key];
        expect(bounds.min).toBeLessThan(bounds.max);
      }
    });

    it("all step values are positive", () => {
      for (const key of Object.keys(sliderBounds) as Array<
        keyof typeof sliderBounds
      >) {
        const bounds = sliderBounds[key];
        expect(bounds.step).toBeGreaterThan(0);
      }
    });
  });
});
