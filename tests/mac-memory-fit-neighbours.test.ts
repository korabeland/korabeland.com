import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type DeviceOption,
  type DeviceType,
  defaultDevice,
  deviceTypes,
  memoryBounds,
  quickPickRamGb,
} from "../src/components/MacMemoryFit/neighbours";

describe("device types", () => {
  it("exports exactly three device types in order", () => {
    const ids = deviceTypes.map((d) => d.deviceType);
    expect(ids).toEqual(["mac", "gpu", "cpu"]);
  });

  it("matches the Section 2 labels from docs/lab/will-it-fit.md", () => {
    expect(deviceTypes[0].label).toBe("Apple Silicon Mac (unified memory)");
    expect(deviceTypes[1].label).toBe(
      "Windows / Linux PC (dedicated GPU VRAM)",
    );
    expect(deviceTypes[2].label).toBe(
      "Laptop / PC (system RAM, slower CPU mode)",
    );
  });

  it("matches the Section 2 reserve rules from docs/lab/will-it-fit.md", () => {
    expect(deviceTypes[0].reserveRule).toBe("max(4 GB, 25% of RAM)");
    expect(deviceTypes[1].reserveRule).toBe("clamp(1.0 to 2.5 GB, 8% of VRAM)");
    expect(deviceTypes[2].reserveRule).toBe("clamp(4 to 10 GB, 25% of RAM)");
  });

  it("matches the Section 2 short notes from docs/lab/will-it-fit.md", () => {
    expect(deviceTypes[0].shortNote).toBe("Mac keeps ~25% free for OS & apps");
    expect(deviceTypes[1].shortNote).toBe(
      "GPU keeps ~1 to 2.5 GB for display & buffers",
    );
    expect(deviceTypes[2].shortNote).toBe(
      "System keeps ~25% free for OS & apps (slower CPU mode)",
    );
  });

  it("marks every device type as illustrative", () => {
    for (const d of deviceTypes) {
      expect(d.illustrative).toBe(true);
    }
  });

  it("exports the exact DeviceType union", () => {
    expectTypeOf<DeviceType>().toEqualTypeOf<"mac" | "gpu" | "cpu">();
  });

  it("exports the exact DeviceOption type", () => {
    expectTypeOf<DeviceOption>().toEqualTypeOf<(typeof deviceTypes)[number]>();
    expectTypeOf<DeviceOption["deviceType"]>().toEqualTypeOf<
      "mac" | "gpu" | "cpu"
    >();
    expectTypeOf<DeviceOption["illustrative"]>().toEqualTypeOf<true>();
  });
});

describe("quick-pick presets and defaults", () => {
  it("exports the Section 2 quick-pick RAM presets in order", () => {
    expect(quickPickRamGb).toEqual([8, 16, 24, 32, 48, 64, 128]);
  });

  it("defaults to a mac with 48 GB per Section 2", () => {
    expect(defaultDevice).toEqual({ deviceType: "mac", totalRamGb: 48 });
  });

  it("exports the Section 2 memory input bounds", () => {
    expect(memoryBounds).toEqual({ min: 4, max: 512, step: 1 });
  });
});
