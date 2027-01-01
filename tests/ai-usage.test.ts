import { describe, expect, it } from "vitest";
import {
  formatTokens,
  lastDay,
  readFigures,
} from "@/components/AiUsage/figures";
import saved from "@/components/AiUsage/figures.json";

// Source: the owner's ask that a check allow only months, model families,
// totals and fixed labels, because the file sits in a public repository.
describe("the AI usage file", () => {
  type File = Record<string, unknown> & {
    months: Record<string, unknown>[];
    pullRequests: Record<string, unknown>;
  };
  const tokens = { readAgain: 1, otherRead: 1, written: 1 };

  it.each<[string, (file: File) => void]>([
    [
      "a project name beside a month's figures",
      ({ months }) => {
        months[0].project = "example-project";
      },
    ],
    [
      "a project name as a pull request total",
      ({ pullRequests }) => {
        pullRequests["example-project"] = 0;
      },
    ],
    [
      "a figure for one day",
      ({ months }) => {
        months[0].month = "2026-03-19";
      },
    ],
    [
      "a model name that is not on the list",
      ({ months }) => {
        months[0].tokens = { "Example Model": tokens };
      },
    ],
    [
      "a cost",
      ({ months }) => {
        months[0].tokens = { "Claude Opus": { ...tokens, cost: 1 } };
      },
    ],
    [
      "words where a number belongs",
      ({ months }) => {
        months[0].tokens = { "Claude Opus": { ...tokens, written: "a title" } };
      },
    ],
    [
      "a note about the file",
      (file) => {
        file.note = "counted from example-project";
      },
    ],
    [
      "a month left out",
      ({ months }) => {
        const [quiet] = months.splice(2, 1);
        months[0].pullRequests =
          Number(months[0].pullRequests) + Number(quiet.pullRequests);
      },
    ],
    [
      "public and private pull requests that do not add up to the months",
      ({ pullRequests }) => {
        pullRequests.private = Number(pullRequests.private) + 1;
      },
    ],
  ])("refuses %s", (_, spoil) => {
    const file = structuredClone(saved) as unknown as File;
    expect(() => readFigures(file)).not.toThrow();
    spoil(file);
    expect(() => readFigures(file)).toThrow();
  });
});

// Source: the page shows its dates and links to the same days on GitHub.
it.each([
  ["2026-12", "2026-12-31", "December 31, 2026"],
  ["2027-02", "2027-02-28", "February 28, 2027"],
])("ends %s on its last day", (month, iso, name) => {
  const [first] = readFigures(saved).months;
  expect(
    lastDay({
      months: [{ ...first, month }],
      pullRequests: { public: 0, private: 0 },
    }),
  ).toEqual({ iso, name });
});

// Source: every total on the page is a rounded number a reader can say aloud.
it.each([
  [12_715_091_058, "12.7 billion", "12.7B"],
  [999_700_000, "1.0 billion", "1.0B"],
  [137_049_972, "137 million", "137M"],
  [3_600_000, "3.6 million", "3.6M"],
  [408, "408", "408"],
  [0, "0", "0"],
])("writes %i tokens as %s", (count, long, short) => {
  expect(formatTokens(count)).toBe(long);
  expect(formatTokens(count, true)).toBe(short);
});
