import { describe, expect, it } from "vitest";
import {
  type Model,
  type ModelCategory,
  models,
} from "../src/components/MacMemoryFit/models";

// Values typed by hand from docs/lab/will-it-fit.md section 3 (Model catalog).
describe("models", () => {
  it("exports nine model entries", () => {
    expect(models).toHaveLength(9);
  });

  it("has the correct ids in table order", () => {
    const ids = models.map((m) => m.id);
    expect(ids).toEqual([
      "qwen4_35b",
      "qwen38_28b",
      "gemma26b",
      "muse",
      "gemma31b",
      "gemma12b",
      "qwen9b",
      "qwen4b",
      "parakeet",
    ]);
  });

  it("has the correct categories", () => {
    const categories = models.map((m) => m.category);
    expect(categories).toEqual([
      "best",
      "best",
      "best",
      "best",
      "best",
      "chat",
      "small",
      "small",
      "small",
    ]);
  });

  it("has the correct labels", () => {
    const labels = models.map((m) => m.label);
    expect(labels).toEqual([
      "Qwen 4 35B A3B (4-bit)",
      "Qwen 3.8 28B (4-bit)",
      "Gemma 4 26B A4B (4-bit)",
      "Muse Glimmer 1.5 (dense)",
      "Gemma 4 31B (dense, 8-bit)",
      "Gemma 4 12B (4-bit)",
      "Qwen 3.5 9B (4-bit)",
      "Qwen 3.5 4B (4-bit)",
      "Parakeet TDT 0.6B v3",
    ]);
  });

  it("has the correct speed tags", () => {
    const speeds = models.map((m) => m.speed);
    expect(speeds).toEqual([
      "Fast · sparse (MoE)",
      "Strong balance",
      "Fast · sparse",
      "Slower · stronger on code",
      "High-end dense",
      "Balanced speed",
      "Fast everyday chat",
      "Very fast light tasks",
      "Voice-to-text (~2 GB)",
    ]);
  });

  it("has the correct notes", () => {
    const notes = models.map((m) => m.note);
    expect(notes).toEqual([
      "My daily 48 GB pick",
      "48 GB coding option",
      "48 GB experiment",
      "Better coding in my tests",
      "Next memory tier",
      "Also powers Google Eloquent",
      "Tested on smaller budgets",
      "Tested on smaller budgets",
      "25 languages · local dictation",
    ]);
  });

  it("has the correct weightsGb values", () => {
    const weights = models.map((m) => m.weightsGb);
    expect(weights).toEqual([21.0, 17.5, 16.0, 20.0, 33.0, 7.5, 5.8, 2.8, 2.0]);
  });

  it("has the correct cacheGb values", () => {
    const caches = models.map((m) => m.cacheGb);
    expect(caches).toEqual([2.2, 2.0, 1.8, 2.6, 3.0, 1.4, 1.2, 0.8, 0.4]);
  });

  it("has the correct commands", () => {
    const commands = models.map((m) => m.command);
    expect(commands).toEqual([
      "ollama run qwen4:35b-a3b-nvfp4-64k",
      "ollama run qwen3.8:27b-mlx",
      "ollama run gemma4:26b",
      "Dense model (check local tag)",
      "ollama run gemma4:31b",
      "ollama run gemma4:12b",
      "ollama run qwen3.5:9b",
      "ollama run qwen3.5:4b",
      "Parakeet / Parrot / Eloquent",
    ]);
  });

  it("has the correct priorities, with muse unranked", () => {
    const priorities = models.map((m) => m.priority);
    expect(priorities).toEqual([2, 3, 4, null, 1, 5, 6, 7, 8]);
  });

  it("exports the Model type", () => {
    const qwen4: Model = models[0];
    expect(qwen4.id).toBe("qwen4_35b");
  });

  it("exports the ModelCategory type", () => {
    const category: ModelCategory = "best";
    expect(category).toBe("best");
  });
});
