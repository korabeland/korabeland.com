#!/usr/bin/env tsx
// Post-build checks on the prerendered output in dist/client. Runs as part of
// `pnpm build` (package.json `postbuild`), so a failure fails the build that
// Vercel and CI both run.
//
//   1. Every Ask the Operator citation opens a route that was built and lands
//      on an element id that page really contains.
//   2. The search panel's /ask-index.json is built and is byte-for-byte the
//      corpus the citations were checked against.
//   3. The sitemap is built, lists the public pages and names no unlisted one.
//      The browser suite cannot check this: its development server has no
//      sitemap.
//   4. Analytics loading and pageview requests are exercised by the browser
//      proof in tests/e2e/analytics.spec.ts.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findBrokenCitations } from "../src/lib/ask/citations";
import type { CorpusArtifact } from "../src/lib/ask/types";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const clientDir = resolve(root, "dist/client");
const corpusFile = resolve(root, "src/content/ask-index/corpus.json");

const failures: string[] = [];
function fail(message: string): void {
  failures.push(message);
}

function readRoute(route: string): string | null {
  const candidates =
    route === "/"
      ? [join(clientDir, "index.html")]
      : [join(clientDir, route, "index.html"), join(clientDir, route)];
  for (const file of candidates) {
    try {
      return readFileSync(file, "utf8");
    } catch {
      // Missing file, or a directory for the bare route: try the next one.
    }
  }
  return null;
}

if (!existsSync(clientDir)) {
  console.error(
    "check-built-site: dist/client not found. Run `pnpm build` first.",
  );
  process.exit(1);
}

// 1. Citations.
const artifact = JSON.parse(readFileSync(corpusFile, "utf8")) as CorpusArtifact;
for (const problem of findBrokenCitations(artifact.passages, readRoute)) {
  fail(`citation: ${problem}`);
}

// 2. The file the browser searches.
const served = readRoute("/ask-index.json");
if (served === null) {
  fail("ask-index.json: not in the build output");
} else if (JSON.stringify(JSON.parse(served)) !== JSON.stringify(artifact)) {
  fail("ask-index.json: differs from src/content/ask-index/corpus.json");
}

// 3. The sitemap. The unlisted areas are written out here, not imported from the
// filter, so a wrong filter cannot pass its own check.
if (readRoute("/sitemap-index.xml") === null) {
  fail("sitemap-index.xml: not in the build output");
}
const sitemapPaths = [
  ...(readRoute("/sitemap-0.xml") ?? "").matchAll(/<loc>([^<]+)<\/loc>/g),
].map(([, url]) => new URL(url).pathname);
for (const path of sitemapPaths) {
  if (/^\/(?:dev|for|notes|off-trail)(?:\/|$)/.test(path)) {
    fail(`sitemap: lists the unlisted page ${path}`);
  }
}
if (!sitemapPaths.includes("/about")) fail("sitemap: leaves out /about");

if (failures.length > 0) {
  console.error(
    `check-built-site: ${failures.length} problem(s)\n  ${failures.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(
  `check-built-site: ${artifact.passages.length} passages cite real routes and anchors; the sitemap lists ${sitemapPaths.length} public pages`,
);
