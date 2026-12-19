import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadHeroPicture } from "@/lib/hero-picture";

describe("loadHeroPicture", () => {
  it("selects the largest variant width ≤960 for the poster and builds srcsets from metadata widths", () => {
    const dir = mkdtempSync(join(tmpdir(), "hero-picture-test-"));
    let picture: ReturnType<typeof loadHeroPicture>;
    try {
      writeFileSync(
        join(dir, "personal-os-hero.gen.meta.json"),
        JSON.stringify({ width: 2816, height: 1536, widths: [640, 960, 1280] }),
      );
      picture = loadHeroPicture(dir, "personal-os-hero.png", "test");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }

    expect(picture.posterSrc).toBe("personal-os-hero.gen.960.webp");
    expect(picture.avifSrcset).toContain("personal-os-hero.gen.640.avif 640w");
    expect(picture.avifSrcset).toContain("personal-os-hero.gen.960.avif 960w");
    expect(picture.avifSrcset).toContain(
      "personal-os-hero.gen.1280.avif 1280w",
    );
    expect(picture.webpSrcset).toContain("personal-os-hero.gen.640.webp 640w");
    expect(picture.webpSrcset).toContain("personal-os-hero.gen.960.webp 960w");
    expect(picture.webpSrcset).toContain(
      "personal-os-hero.gen.1280.webp 1280w",
    );
    expect(picture.fallbackSrc).toBe("personal-os-hero.gen.960.png");
    expect(picture.width).toBe(2816);
    expect(picture.height).toBe(1536);
  });

  it("throws a helpful error when the metadata file is missing", () => {
    expect(() =>
      loadHeroPicture("public/notes", "nonexistent.png", "test"),
    ).toThrow(/missing hero variants for "nonexistent\.png"/);
  });
});
