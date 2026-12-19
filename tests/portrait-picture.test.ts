import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadPortraitPicture } from "@/lib/portrait-picture";

describe("loadPortraitPicture", () => {
  let tempDir: string;
  const originalCwd = process.cwd();

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "portrait-picture-test-"));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
    process.chdir(originalCwd);
  });

  it("builds srcsets from metadata widths and uses the JPEG fallback", () => {
    // Create a realistic metadata fixture matching what gen-hero-variants writes
    const portraitDir = join(tempDir, "public", "portrait");
    mkdirSync(portraitDir, { recursive: true });

    const metaContent = JSON.stringify({
      width: 1040,
      height: 1300,
      widths: [360, 720, 1040],
    });

    writeFileSync(
      join(portraitDir, "portrait-illustrated.gen.meta.json"),
      metaContent,
    );

    // Change to temp directory so the reader finds our fixture
    process.chdir(tempDir);

    const picture = loadPortraitPicture("portrait-illustrated");

    expect(picture.avifSrcset).toBe(
      "/portrait/portrait-illustrated.gen.360.avif 360w, " +
        "/portrait/portrait-illustrated.gen.720.avif 720w, " +
        "/portrait/portrait-illustrated.gen.1040.avif 1040w",
    );
    expect(picture.webpSrcset).toBe(
      "/portrait/portrait-illustrated.gen.360.webp 360w, " +
        "/portrait/portrait-illustrated.gen.720.webp 720w, " +
        "/portrait/portrait-illustrated.gen.1040.webp 1040w",
    );
    expect(picture.fallbackSrc).toBe(
      "/portrait/portrait-illustrated.gen.720.jpg",
    );
    expect(picture.width).toBe(1040);
    expect(picture.height).toBe(1300);
  });

  it("throws a helpful error when the metadata file is missing", () => {
    // Change to temp directory (no portrait dir created)
    process.chdir(tempDir);

    expect(() => loadPortraitPicture("nonexistent-portrait")).toThrow(
      /Portrait: missing variants for "nonexistent-portrait"/,
    );
  });
});
