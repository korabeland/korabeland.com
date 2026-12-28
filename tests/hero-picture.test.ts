import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { loadHeroPicture } from "@/lib/hero-picture";

describe("loadHeroPicture", () => {
  it("selects the largest variant width ≤960 for the poster and builds root-relative srcsets from metadata widths", () => {
    const dir = mkdtempSync(join(tmpdir(), "hero-picture-test-"));
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(dir);
    let picture: ReturnType<typeof loadHeroPicture>;
    try {
      mkdirSync(join(dir, "public/notes"), { recursive: true });
      writeFileSync(
        join(dir, "public/notes/personal-os-hero.gen.meta.json"),
        JSON.stringify({ width: 2816, height: 1536, widths: [640, 960, 1280] }),
      );
      picture = loadHeroPicture("public/notes", "personal-os-hero.png", "test");
    } finally {
      cwd.mockRestore();
      rmSync(dir, { recursive: true, force: true });
    }

    expect(picture.posterSrc).toBe("/notes/personal-os-hero.gen.960.webp");
    expect(picture.avifSrcset).toContain(
      "/notes/personal-os-hero.gen.640.avif 640w",
    );
    expect(picture.avifSrcset).toContain(
      "/notes/personal-os-hero.gen.960.avif 960w",
    );
    expect(picture.avifSrcset).toContain(
      "/notes/personal-os-hero.gen.1280.avif 1280w",
    );
    expect(picture.webpSrcset).toContain(
      "/notes/personal-os-hero.gen.640.webp 640w",
    );
    expect(picture.webpSrcset).toContain(
      "/notes/personal-os-hero.gen.960.webp 960w",
    );
    expect(picture.webpSrcset).toContain(
      "/notes/personal-os-hero.gen.1280.webp 1280w",
    );
    expect(picture.fallbackSrc).toBe("/notes/personal-os-hero.gen.960.png");
    expect(picture.width).toBe(2816);
    expect(picture.height).toBe(1536);
  });

  it("throws a helpful error when the metadata file is missing", () => {
    expect(() =>
      loadHeroPicture("public/notes", "nonexistent.png", "test"),
    ).toThrow(/missing hero variants for "nonexistent\.png"/);
  });
});
