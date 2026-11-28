#!/usr/bin/env tsx
// Generates src/content/shift-log/contributions.json (the R9 shift-log grid data)
// from the GitHub GraphQL contribution calendar. Mirrors gen-trail-register's
// resilience contract: on ANY failure (missing token, non-200, timeout, shape mismatch)
// it copies the committed seed and exits 0, so a failed fetch never fails the
// build. Chained into `prebuild` only (NOT `predev`): Playwright's webServer
// runs `pnpm dev`, and a live fetch there would regenerate the JSON from real
// data on every test run, drifting colophon baselines daily. Dev and tests
// deliberately serve the committed seed via the loader's fallback.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  emitSeedFallbackWarning,
  fetchCalendarWithReason,
  type SeedFallbackReason,
} from "./shift-log-fetch";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const defaultRepoRoot = resolve(__dirname, "..");

export interface GenerateShiftLogOptions {
  repoRoot?: string;
  outFile?: string;
  seedFile?: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  log?: (message: string) => void;
  warn?: (message: string) => void;
}

/**
 * tsx does NOT auto-load .env.local (only Astro/Vite does), so a local
 * with-token run needs a manual parse. Vercel's real process.env still wins.
 */
function resolveToken(repoRoot: string, env: NodeJS.ProcessEnv): string | null {
  const envToken = env.GITHUB_CONTRIB_TOKEN?.trim();
  if (envToken) return envToken;
  const envLocal = resolve(repoRoot, ".env.local");
  if (!existsSync(envLocal)) return null;
  try {
    for (const line of readFileSync(envLocal, "utf8").split("\n")) {
      const match = line.match(/^\s*GITHUB_CONTRIB_TOKEN\s*=\s*(.+?)\s*$/);
      if (match) {
        const parsed = match[1].replace(/^["']|["']$/g, "").trim();
        if (parsed) return parsed;
      }
    }
  } catch {
    // fall through to null
  }
  return null;
}

function fallbackToSeed(
  reason: SeedFallbackReason,
  seedFile: string,
  outFile: string,
  env: NodeJS.ProcessEnv,
  warn: (message: string) => void,
  log: (message: string) => void,
): void {
  if (!existsSync(seedFile)) {
    throw new Error(
      `gen-shift-log: fetch unavailable and no seed at ${seedFile}`,
    );
  }
  copyFileSync(seedFile, outFile);
  emitSeedFallbackWarning(reason, outFile, { env, warn, log });
}

export async function generateShiftLog({
  repoRoot = defaultRepoRoot,
  outFile = resolve(repoRoot, "src/content/shift-log/contributions.json"),
  seedFile = resolve(repoRoot, "src/content/shift-log/contributions.seed.json"),
  env = process.env,
  fetchImpl = fetch,
  timeoutMs,
  log = console.log,
  warn = console.warn,
}: GenerateShiftLogOptions = {}): Promise<"live" | "seed"> {
  mkdirSync(dirname(outFile), { recursive: true });

  const token = resolveToken(repoRoot, env);
  if (!token) {
    fallbackToSeed({ kind: "no-token" }, seedFile, outFile, env, warn, log);
    return "seed";
  }

  const { calendar, reason } = await fetchCalendarWithReason(token, {
    fetchImpl,
    timeoutMs,
  });
  if (!calendar) {
    fallbackToSeed(
      { kind: "fetch-failed", detail: reason ?? undefined },
      seedFile,
      outFile,
      env,
      warn,
      log,
    );
    return "seed";
  }

  const payload = {
    fetchedAt: new Date().toISOString().slice(0, 10),
    source: "api" as const,
    total: calendar.total,
    weeks: calendar.weeks,
  };
  writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  log(
    `gen-shift-log: LIVE — wrote ${calendar.total} contributions, ${calendar.weeks.length} weeks → ${outFile}`,
  );
  return "live";
}

function resolveRealPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

const isDirectRun =
  process.argv[1] !== undefined &&
  resolveRealPath(process.argv[1]) ===
    resolveRealPath(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const defaultOutDir = resolve(defaultRepoRoot, "src/content/shift-log");
  const defaultOutFile = resolve(defaultOutDir, "contributions.json");
  const defaultSeedFile = resolve(defaultOutDir, "contributions.seed.json");

  generateShiftLog().catch((err) => {
    // Last-resort guard: even an unexpected throw must not fail the build if a
    // seed exists. Only a genuinely missing seed is fatal.
    const detail = `unexpected error: ${(err as Error).message}`;
    try {
      fallbackToSeed(
        { kind: "fetch-failed", detail },
        defaultSeedFile,
        defaultOutFile,
        process.env,
        console.warn,
        console.log,
      );
    } catch (seedErr) {
      console.error((seedErr as Error).message);
      process.exit(1);
    }
  });
}
