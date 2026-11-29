// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import seedJson from "@/content/shift-log/contributions.seed.json";
import { generateShiftLog } from "../scripts/gen-shift-log";
import {
  FETCH_TIMEOUT_MS,
  fetchCalendar,
  formatCiFallbackAnnotation,
} from "../scripts/shift-log-fetch";

// Drives the build-time GitHub fetch with an injected fetch, so every failure
// path is deterministic and offline. The script's contract: ANY failure yields
// null (the caller then copies the committed seed), and a stalled request must
// be cut off rather than hold the build.

type Day = {
  date: string;
  contributionCount: number;
  contributionLevel: string;
};

function calendarResponse(weekCount: number, days: Day[] = []): Response {
  const weeks = Array.from({ length: weekCount }, () => ({
    contributionDays: days,
  }));
  return Response.json({
    data: {
      viewer: {
        contributionsCollection: {
          contributionCalendar: { totalContributions: 7, weeks },
        },
      },
    },
  });
}

// A fetch that never answers on its own and, like the real one, rejects when
// the caller's abort signal fires.
function stalledFetch(): typeof fetch {
  return ((_url: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () =>
        reject(init.signal?.reason),
      );
    })) as typeof fetch;
}

describe("fetchCalendar", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives up on a stalled request once the timeout elapses", async () => {
    const started = Date.now();
    const result = await fetchCalendar("token", {
      fetchImpl: stalledFetch(),
      timeoutMs: 50,
    });
    expect(result).toBeNull();
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(console.warn).toHaveBeenCalledWith(
      "gen-shift-log: fetch timed out after 50ms",
    );
  });

  it("gives up when the response starts but the body stalls", async () => {
    const stalledBody = ((_url: unknown, init?: RequestInit) =>
      Promise.resolve({
        ok: true,
        json: () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(init.signal?.reason),
            );
          }),
      })) as unknown as typeof fetch;
    await expect(
      fetchCalendar("token", { fetchImpl: stalledBody, timeoutMs: 20 }),
    ).resolves.toBeNull();
  });

  it("passes an abort signal to fetch", async () => {
    const fetchImpl = vi.fn(async () => calendarResponse(0));
    await fetchCalendar("token", { fetchImpl });
    const init = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init[1].signal).toBeInstanceOf(AbortSignal);
  });

  it("returns null on a network error", async () => {
    const fetchImpl = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    await expect(fetchCalendar("token", { fetchImpl })).resolves.toBeNull();
  });

  it("returns null on a non-200 response", async () => {
    const fetchImpl = (async () =>
      new Response("nope", { status: 502 })) as typeof fetch;
    await expect(fetchCalendar("token", { fetchImpl })).resolves.toBeNull();
  });

  it("returns null when the response has too few weeks", async () => {
    const fetchImpl = (async () => calendarResponse(10)) as typeof fetch;
    await expect(fetchCalendar("token", { fetchImpl })).resolves.toBeNull();
  });

  it("returns the validated calendar unchanged on success", async () => {
    const days: Day[] = [
      {
        date: "2026-01-01",
        contributionCount: 3,
        contributionLevel: "SECOND_QUARTILE",
      },
      { date: "2026-01-02", contributionCount: 0, contributionLevel: "NONE" },
    ];
    const fetchImpl = (async () => calendarResponse(53, days)) as typeof fetch;
    const result = await fetchCalendar("token", { fetchImpl });
    expect(result?.total).toBe(7);
    expect(result?.weeks).toHaveLength(53);
    expect(result?.weeks[0].days).toEqual([
      { date: "2026-01-01", count: 3, level: "SECOND_QUARTILE" },
      { date: "2026-01-02", count: 0, level: "NONE" },
    ]);
  });

  it("keeps the default timeout well above a normal GitHub response", () => {
    expect(FETCH_TIMEOUT_MS).toBeGreaterThanOrEqual(10_000);
    expect(FETCH_TIMEOUT_MS).toBeLessThanOrEqual(30_000);
  });
});

// The seed the failure path falls back to must itself be a valid calendar.
describe("seed fallback data", () => {
  it("has the 52+ weeks the live path demands", () => {
    expect(seedJson.weeks.length).toBeGreaterThanOrEqual(52);
  });
});

describe("generateShiftLog fallback warnings", () => {
  let scratchDir: string;
  let seedFile: string;
  let outFile: string;

  beforeEach(() => {
    scratchDir = mkdtempSync(join(tmpdir(), "shift-log-gen-"));
    seedFile = join(scratchDir, "contributions.seed.json");
    outFile = join(scratchDir, "contributions.json");
    writeFileSync(seedFile, `${JSON.stringify(seedJson)}\n`, "utf8");
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(scratchDir, { recursive: true, force: true });
  });

  it("warns loudly in build logs on missing token without CI annotation outside GitHub Actions", async () => {
    const logs: string[] = [];
    const warns: string[] = [];

    const mode = await generateShiftLog({
      repoRoot: scratchDir,
      seedFile,
      outFile,
      env: {},
      log: (msg) => logs.push(msg),
      warn: (msg) => warns.push(msg),
    });

    expect(mode).toBe("seed");
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(seedJson);
    expect(warns.join("\n")).toMatch(/SEED FALLBACK.*no token/i);
    expect(logs.some((line) => line.startsWith("::warning::"))).toBe(false);
  });

  it("emits a GitHub Actions ::warning:: annotation naming no token in CI", async () => {
    const logs: string[] = [];
    const warns: string[] = [];

    const mode = await generateShiftLog({
      repoRoot: scratchDir,
      seedFile,
      outFile,
      env: { GITHUB_ACTIONS: "true" },
      log: (msg) => logs.push(msg),
      warn: (msg) => warns.push(msg),
    });

    expect(mode).toBe("seed");
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(seedJson);
    expect(warns.join("\n")).toMatch(/SEED FALLBACK.*no token/i);
    expect(logs.find((line) => line.startsWith("::warning::"))).toMatch(
      /no token/i,
    );
  });

  it("emits build warning and CI ::warning:: annotation naming fetch failed on HTTP error", async () => {
    const logs: string[] = [];
    const warns: string[] = [];
    const fetchImpl = (async () =>
      new Response("bad gateway", { status: 502 })) as typeof fetch;

    const mode = await generateShiftLog({
      repoRoot: scratchDir,
      seedFile,
      outFile,
      env: { GITHUB_ACTIONS: "true", GITHUB_CONTRIB_TOKEN: "test-token" },
      fetchImpl,
      log: (msg) => logs.push(msg),
      warn: (msg) => warns.push(msg),
    });

    expect(mode).toBe("seed");
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(seedJson);
    expect(warns.join("\n")).toMatch(/SEED FALLBACK.*fetch failed.*502/i);
    expect(logs.find((line) => line.startsWith("::warning::"))).toMatch(
      /fetch failed.*502/i,
    );
  });

  it("writes live data with no fallback warning or CI annotation on success", async () => {
    const logs: string[] = [];
    const warns: string[] = [];
    const fetchImpl = (async () =>
      calendarResponse(53, [
        {
          date: "2026-01-01",
          contributionCount: 4,
          contributionLevel: "SECOND_QUARTILE",
        },
      ])) as typeof fetch;

    const mode = await generateShiftLog({
      repoRoot: scratchDir,
      seedFile,
      outFile,
      env: { GITHUB_ACTIONS: "true", GITHUB_CONTRIB_TOKEN: "test-token" },
      fetchImpl,
      log: (msg) => logs.push(msg),
      warn: (msg) => warns.push(msg),
    });

    expect(mode).toBe("live");
    const written = JSON.parse(readFileSync(outFile, "utf8"));
    expect(written.source).toBe("api");
    expect(written.total).toBe(7);
    expect(warns).toHaveLength(0);
    expect(logs.some((line) => line.startsWith("::warning::"))).toBe(false);
  });

  it("escapes newlines and percent signs in GitHub Actions warning annotations", () => {
    const line = formatCiFallbackAnnotation({
      kind: "fetch-failed",
      detail: "50% error\nline two\rline three",
    });
    expect(line.startsWith("::warning::")).toBe(true);
    expect(line).not.toContain("\n");
    expect(line).not.toContain("\r");
    expect(line).toContain("50%25 error%0Aline two%0Dline three");
  });

  it("falls back to seed with a no-token warning when GITHUB_CONTRIB_TOKEN is whitespace-only", async () => {
    const logs: string[] = [];
    const warns: string[] = [];

    const mode = await generateShiftLog({
      repoRoot: scratchDir,
      seedFile,
      outFile,
      env: { GITHUB_ACTIONS: "true", GITHUB_CONTRIB_TOKEN: "   " },
      log: (msg) => logs.push(msg),
      warn: (msg) => warns.push(msg),
    });

    expect(mode).toBe("seed");
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(seedJson);
    expect(warns.join("\n")).toMatch(/SEED FALLBACK.*no token/i);
    expect(logs.find((line) => line.startsWith("::warning::"))).toMatch(
      /no token/i,
    );
  });
});
