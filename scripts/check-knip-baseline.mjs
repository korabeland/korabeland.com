import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const baseline = JSON.parse(
  readFileSync(new URL("../knip-baseline.json", import.meta.url), "utf8"),
);
const result = spawnSync("pnpm", ["exec", "knip", "--reporter", "json"], {
  cwd: new URL("..", import.meta.url),
  encoding: "utf8",
  maxBuffer: 16 * 1024 * 1024,
});

if (result.error) {
  console.error(`Could not run Knip: ${result.error.message}`);
  process.exit(1);
}

let report;
try {
  report = JSON.parse(result.stdout);
} catch {
  console.error(
    result.stderr ||
      result.stdout ||
      `Knip exited with status ${result.status}`,
  );
  process.exit(1);
}

if (!Array.isArray(report.issues)) {
  console.error("Knip did not return an issues list.");
  process.exit(1);
}

function collectFindings(issues) {
  const findings = [];
  for (const issue of issues) {
    for (const [type, values] of Object.entries(issue)) {
      if (type === "file" || !Array.isArray(values)) continue;
      for (const value of values) {
        const name =
          value.name ??
          value.file ??
          value.dependency ??
          value.binary ??
          JSON.stringify(value);
        findings.push({ type, file: issue.file, name });
      }
    }
  }
  return findings;
}

const identity = ({ type, file, name }) => `${type}\0${file}\0${name}`;
const baselineFindings = Object.entries(baseline.findings).flatMap(
  ([type, items]) => items.map((item) => ({ type, ...item })),
);
if (baselineFindings.length !== baseline.total) {
  console.error("The Knip baseline total does not match its grouped findings.");
  process.exit(1);
}

const findings = collectFindings(report.issues);
if (result.status !== 0 && (result.status !== 1 || findings.length === 0)) {
  console.error(
    result.stderr ||
      `Knip exited with status ${result.status} without findings.`,
  );
  process.exit(1);
}

const allowed = new Set(baselineFindings.map(identity));
const newFindings = findings.filter(
  (finding) => !allowed.has(identity(finding)),
);

if (newFindings.length > 0) {
  console.error("New Knip findings:");
  for (const finding of newFindings) {
    console.error(`  ${finding.type}: ${finding.name} in ${finding.file}`);
  }
  process.exit(1);
}

console.log(
  `Knip passed. ${baselineFindings.length} known findings are held for cleanup review.`,
);
