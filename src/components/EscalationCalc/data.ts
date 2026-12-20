export interface Preset {
  id: string;
  label: string;
  jobSizeKTokens: number;
  cloudPricePerK: number;
  localPricePerK: number;
  monitorCost: number;
  takeoverRate: number;
}

export const presets = [
  {
    id: "small-fix",
    label: "Small fix",
    jobSizeKTokens: 20,
    cloudPricePerK: 0.006,
    localPricePerK: 0.0002,
    monitorCost: 0.04,
    takeoverRate: 0.15,
  },
  {
    id: "test-file",
    label: "Test file (default)",
    jobSizeKTokens: 100,
    cloudPricePerK: 0.006,
    localPricePerK: 0.0002,
    monitorCost: 0.05,
    takeoverRate: 0.3,
  },
  {
    id: "refactor",
    label: "Refactor",
    jobSizeKTokens: 250,
    cloudPricePerK: 0.006,
    localPricePerK: 0.0002,
    monitorCost: 0.08,
    takeoverRate: 0.55,
  },
] as const satisfies readonly Preset[];

export const defaultPresetId = "test-file";

export const sliderBounds = {
  jobSizeKTokens: { min: 10, max: 500, step: 10 },
  cloudPricePerK: { min: 0.001, max: 0.02, step: 0.001 },
  localPricePerK: { min: 0, max: 0.005, step: 0.0001 },
  monitorCost: { min: 0, max: 1, step: 0.01 },
  takeoverRate: { min: 0, max: 1, step: 0.01 },
} as const;
