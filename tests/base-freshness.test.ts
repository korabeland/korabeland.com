import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

// Hermetic tests for the pre-commit hook and its stale-base guard,
// scripts/check-base-freshness.sh. Builds throwaway git repos (a bare "origin"
// plus a checkout that sits a controlled number of commits behind it) and
// asserts the guard blocks only when the base has drifted past the threshold,
// and fails soft on every environmental problem. No network: "origin" is a
// local bare repo, so the guard's `git fetch origin main` resolves offline.
// Shaped after tests/verify-scope.test.ts (scratch repo + execFileSync +
// exit-code capture).

const repoRoot = resolve(__dirname, "..");
const guard = resolve(repoRoot, "scripts/check-base-freshness.sh");

// Deterministic identity, isolated from the user's global/system git config so
// the test can't pick up a stray hook or credential helper.
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_SYSTEM: "/dev/null",
};

// The guard fail-soft-SKIPS when no `timeout` binary exists (it can't bound the
// fetch), which would make the block-path assertion pass for the wrong reason.
// Present on CI ubuntu and brew-coreutils macOS; skip the block test if absent.
const HAS_TIMEOUT = (() => {
  try {
    execFileSync("bash", ["-c", "command -v timeout || command -v gtimeout"], {
      stdio: "pipe",
    });
    return true;
  } catch {
    return false;
  }
})();

function git(cwd: string, ...args: string[]): void {
  execFileSync("git", args, { cwd, env: GIT_ENV, stdio: "pipe" });
}

const scratchDirs: string[] = [];

// Build a checkout whose HEAD sits exactly `behind` commits behind origin/main.
// `files` are copied from this repo, file modes included, into the base commit.
function makeScenario(behind: number, files: string[] = []): { work: string } {
  const dir = mkdtempSync(join(tmpdir(), "base-fresh-"));
  scratchDirs.push(dir);
  const origin = join(dir, "origin.git");
  const pusher = join(dir, "pusher");
  const work = join(dir, "work");

  execFileSync("git", ["init", "--bare", "-b", "main", origin], {
    env: GIT_ENV,
    stdio: "pipe",
  });

  // `pusher` seeds origin/main with the base commit, then later advances it.
  execFileSync("git", ["init", "-b", "main", pusher], {
    env: GIT_ENV,
    stdio: "pipe",
  });
  git(pusher, "remote", "add", "origin", origin);
  writeFileSync(join(pusher, "f.txt"), "0\n");
  for (const file of files) cpSync(join(repoRoot, file), join(pusher, file));
  git(pusher, "add", "-A");
  git(pusher, "commit", "-m", "c0");
  git(pusher, "push", "-u", "origin", "main");

  // `work` clones origin at the base commit — this is the checkout under test.
  execFileSync("git", ["clone", origin, work], { env: GIT_ENV, stdio: "pipe" });

  // Advance origin/main by `behind` commits WITHOUT touching `work`.
  for (let i = 1; i <= behind; i++) {
    writeFileSync(join(pusher, "f.txt"), `${i}\n`);
    git(pusher, "add", "-A");
    git(pusher, "commit", "-m", `c${i}`);
  }
  if (behind > 0) git(pusher, "push", "origin", "main");

  return { work };
}

function runGuard(
  cwd: string,
  env: Record<string, string> = {},
): { out: string; exitCode: number } {
  try {
    // Merge stderr into stdout (the guard writes all messages to stderr) so a
    // single stream carries both the message and — via the exit code — the verdict.
    const out = execFileSync("bash", ["-c", 'bash "$1" 2>&1', "bash", guard], {
      cwd,
      env: { ...GIT_ENV, ...env },
      encoding: "utf8",
    });
    return { out, exitCode: 0 };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; status?: number };
    return {
      out: `${err.stdout ?? ""}${err.stderr ?? ""}`,
      exitCode: err.status ?? 1,
    };
  }
}

const HOOK_FILES = [
  ".husky/pre-commit",
  "package.json",
  "scripts/check-base-freshness.sh",
  "scripts/check-new-artifacts.sh",
];

// Does what `pnpm install` does for the hook: runs the `prepare` script.
function installHook(checkout: string): void {
  const { scripts } = JSON.parse(
    readFileSync(join(checkout, "package.json"), "utf8"),
  ) as { scripts: Record<string, string> };
  execFileSync("sh", ["-c", scripts.prepare], {
    cwd: checkout,
    env: GIT_ENV,
    stdio: "pipe",
  });
}

// Commits one new file with a stand-in `pnpm` that records each check it is
// asked to run, and fails the one named by FAILING_CHECK.
function commitWithHook(
  checkout: string,
  env: Record<string, string> = {},
  file = "new.txt",
): { exitCode: number; pnpmCalls: string[] } {
  const dir = mkdtempSync(join(tmpdir(), "hook-pnpm-"));
  scratchDirs.push(dir);
  const bin = join(dir, "bin");
  const log = join(dir, "calls");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "pnpm"),
    '#!/bin/sh\necho "$1" >> "$PNPM_CALLS"\n[ "$1" != "$FAILING_CHECK" ]\n',
    { mode: 0o755 },
  );

  writeFileSync(join(checkout, file), "new\n");
  git(checkout, "add", file);
  let exitCode = 0;
  try {
    execFileSync("git", ["commit", "-m", "new"], {
      cwd: checkout,
      env: {
        ...GIT_ENV,
        PATH: `${bin}${delimiter}${process.env.PATH}`,
        PNPM_CALLS: log,
        ...env,
      },
      stdio: "pipe",
    });
  } catch (error) {
    exitCode = (error as { status?: number }).status ?? 1;
  }
  const calls = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
  return { exitCode, pnpmCalls: calls ? calls.split("\n") : [] };
}

afterAll(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});

// Each test builds three git repositories with about a dozen git processes, so
// its time is set by how fast the machine starts them: under 1s usually, 14.5s
// once on a slow CI runner, which the 5s default read as a failure.
describe("check-base-freshness stale-base guard", { timeout: 60_000 }, () => {
  it("passes when the base is within the threshold", () => {
    const { work } = makeScenario(1); // 1 behind, default threshold 10
    const { exitCode } = runGuard(work);
    expect(exitCode).toBe(0);
  });

  it.skipIf(!HAS_TIMEOUT)(
    "blocks when the base is past the threshold, naming remedy and escape hatch",
    () => {
      const { work } = makeScenario(2); // 2 behind, threshold lowered to 1
      const { out, exitCode } = runGuard(work, { STALE_BASE_THRESHOLD: "1" });
      expect(exitCode).toBe(1);
      expect(out).toContain("BLOCKED");
      expect(out).toMatch(/rebase origin\/main/); // remedy
      expect(out).toContain("STALE_BASE_OK"); // escape hatch
    },
  );

  it("passes with the escape hatch even when past the threshold", () => {
    const { work } = makeScenario(2);
    const { out, exitCode } = runGuard(work, {
      STALE_BASE_THRESHOLD: "1",
      STALE_BASE_OK: "1",
    });
    expect(exitCode).toBe(0);
    expect(out).toContain("STALE_BASE_OK=1 set");
  });

  it("treats a non-numeric threshold as misconfiguration and falls back to the default", () => {
    const { work } = makeScenario(1); // 1 behind — within the default 10
    const { out, exitCode } = runGuard(work, { STALE_BASE_THRESHOLD: "abc" });
    // Without the fallback, `[ 1 -le abc ]` errors and the guard would block.
    expect(exitCode).toBe(0);
    expect(out).toContain("using default 10");
  });

  it("fails soft (passes) when origin is unreachable", () => {
    const { work } = makeScenario(2);
    git(work, "remote", "set-url", "origin", join(work, "..", "no-such.git"));
    // Even with an impossible threshold, an unreachable origin must not block.
    const { exitCode } = runGuard(work, { STALE_BASE_THRESHOLD: "0" });
    expect(exitCode).toBe(0);
  });
});

// Reproduces a real fault: AGENTS.md said every commit ran `.husky/pre-commit`,
// but nothing pointed git at the folder and git skips a hook file that is not
// executable, so no commit was ever checked.
describe("pre-commit hook", { timeout: 60_000 }, () => {
  it("runs the project checks in every copy after one install in a worktree", () => {
    const { work } = makeScenario(0, HOOK_FILES);
    const worktree = join(work, "..", "worktree");
    git(work, "worktree", "add", "-b", "second", worktree);
    installHook(worktree);

    for (const checkout of [work, worktree]) {
      const { exitCode, pnpmCalls } = commitWithHook(checkout);
      expect(exitCode).toBe(0);
      expect(pnpmCalls).toEqual(["verify", "knip"]);
    }
  });

  it.each([
    { failing: "verify", ran: ["verify"] },
    { failing: "knip", ran: ["verify", "knip"] },
  ])("refuses the commit when $failing fails", ({ failing, ran }) => {
    const { work } = makeScenario(0, HOOK_FILES);
    installHook(work);
    const { exitCode, pnpmCalls } = commitWithHook(work, {
      FAILING_CHECK: failing,
    });
    expect(exitCode).not.toBe(0);
    expect(pnpmCalls).toEqual(ran);
  });

  it("refuses a staged log before any check starts", () => {
    const { work } = makeScenario(0, HOOK_FILES);
    installHook(work);
    const { exitCode, pnpmCalls } = commitWithHook(work, {}, "build.log");
    expect(exitCode).not.toBe(0);
    expect(pnpmCalls).toEqual([]);
  });

  it.skipIf(!HAS_TIMEOUT)(
    "refuses a stale base before any check starts",
    () => {
      const { work } = makeScenario(2, HOOK_FILES);
      installHook(work);
      const { exitCode, pnpmCalls } = commitWithHook(work, {
        STALE_BASE_THRESHOLD: "1",
      });
      expect(exitCode).not.toBe(0);
      expect(pnpmCalls).toEqual([]);
    },
  );

  it("leaves an enclosing repository alone when installed from a copy without git", () => {
    const { work } = makeScenario(0, HOOK_FILES);
    const copy = join(work, "unpacked");
    mkdirSync(copy);
    cpSync(join(work, "package.json"), join(copy, "package.json"));
    installHook(copy);
    const { exitCode, pnpmCalls } = commitWithHook(work);
    expect(exitCode).toBe(0);
    expect(pnpmCalls).toEqual([]);
  });
});
