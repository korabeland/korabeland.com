import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { STATUS } from "@/lib/status";

// public/llms.txt is hand-written markdown — it cannot import STATUS the way the
// pages and JSON-LD do, so it is the one surface that can drift from the source
// of truth. This guard fails CI the moment it does. If you change a fact in
// src/lib/status.ts, update llms.txt until these pass. See AGENTS.md "Status facts".
const llms = readFileSync(resolve(process.cwd(), "public/llms.txt"), "utf8");

describe("llms.txt stays in sync with src/lib/status.ts", () => {
  it("names the current base", () => {
    expect(llms).toContain(STATUS.base);
  });

  it("does not describe a relocation under way", () => {
    expect(llms).not.toMatch(/relocating/i);
    expect(STATUS.heroReadout).toBe("⌖ washington dc");
    expect(STATUS.baseCountryCode).toBe("US");
    expect(STATUS.personDescription).toContain("Based in Washington, DC");
  });

  it("states citizenship verbatim", () => {
    expect(llms).toContain(STATUS.citizenship);
  });

  it("states work authorization verbatim", () => {
    expect(llms).toContain(STATUS.authorization);
  });

  it("states the current role targets and employment end date", () => {
    expect(llms).toContain("Washington, DC");
    expect(llms).toContain("CX, marketing, product, AI and operations");
    expect(llms).toContain("ended in August 2026");
  });

  it("keeps the Person description aligned with the systems that scale copy", () => {
    expect(STATUS.personDescription).toBe(
      `Operator with 13 years across marketing, CX and operations. Turns ambiguous problems into systems that scale, now building with AI. Based in ${STATUS.base}; ${STATUS.citizenship}, ${STATUS.authorization}.`,
    );
  });
});
