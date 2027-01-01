import { z } from "astro/zod";
import saved from "./figures.json";

// The counting rules are in docs/lab/ai-usage.md.

/** Every model name the page may print. A name gets in only once its maker has
 *  announced the model. */
export const FAMILIES = [
  "Claude Opus",
  "Claude Sonnet",
  "Claude Haiku",
  "Claude Fable",
  "GPT Luna",
  "GPT Sol",
  "Other GPT",
  "Gemini",
  "Small and open models",
] as const;

type Family = (typeof FAMILIES)[number];

const count = z.number().int().nonnegative();

const tokenCount = z.strictObject({
  readAgain: count,
  otherRead: count,
  written: count,
});

/** The file sits in a public repository, so it may hold months, model families
 *  and totals. Any other key, name or text is refused, which fails the build. */
const figuresFile = z
  .strictObject({
    months: z
      .array(
        z.strictObject({
          month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
          recordsMissing: z.boolean(),
          tokens: z.partialRecord(z.enum(FAMILIES), tokenCount),
          pullRequests: count,
        }),
      )
      .min(1),
    pullRequests: z.strictObject({ public: count, private: count }),
  })
  .refine(
    ({ months }) =>
      months.every(
        ({ month }, i) => i === 0 || month === monthAfter(months[i - 1].month),
      ),
    "Months must follow each other with none left out or repeated",
  )
  .refine(
    ({ months, pullRequests }) =>
      months.reduce((sum, m) => sum + m.pullRequests, 0) ===
      pullRequests.public + pullRequests.private,
    "Public and private pull requests must add up to the monthly ones",
  );

type Figures = z.infer<typeof figuresFile>;
type SavedMonth = Figures["months"][number];
export type Tokens = z.infer<typeof tokenCount>;

export function readFigures(file: unknown): Figures {
  return figuresFile.parse(file);
}

function monthAfter(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m, 1)).toISOString().slice(0, 7);
}

/** What the chart shows, in the order the parts stack from the bottom. The
 *  small families share one part, and the table still lists each. */
export const PARTS: readonly {
  key: string;
  name: string;
  families: readonly Family[];
}[] = [
  { key: "opus", name: "Claude Opus", families: ["Claude Opus"] },
  { key: "sonnet", name: "Claude Sonnet", families: ["Claude Sonnet"] },
  { key: "haiku", name: "Claude Haiku", families: ["Claude Haiku"] },
  { key: "luna", name: "GPT Luna", families: ["GPT Luna"] },
  { key: "sol", name: "GPT Sol", families: ["GPT Sol"] },
  { key: "gemini", name: "Gemini", families: ["Gemini"] },
  {
    key: "others",
    name: "All others",
    families: ["Claude Fable", "Other GPT", "Small and open models"],
  },
];

export type Measure = "all" | "written";

export const allTokens = (t: Tokens): number =>
  t.readAgain + t.otherRead + t.written;

const measured = (t: Tokens | undefined, measure: Measure): number =>
  t ? (measure === "all" ? allTokens(t) : t.written) : 0;

const add = (numbers: number[]): number => numbers.reduce((a, b) => a + b, 0);

/** Tokens of the given families over the given months. */
export function sumTokens(
  months: readonly SavedMonth[],
  families: readonly Family[],
  measure: Measure,
): number {
  return add(
    months.flatMap((m) => families.map((f) => measured(m.tokens[f], measure))),
  );
}

export function sumKinds(months: readonly SavedMonth[]): Tokens {
  const kinds = months.flatMap((m) => Object.values(m.tokens));
  return {
    readAgain: add(kinds.map((t) => t.readAgain)),
    otherRead: add(kinds.map((t) => t.otherRead)),
    written: add(kinds.map((t) => t.written)),
  };
}

const monthName = (month: string, style: "long" | "short"): string =>
  new Intl.DateTimeFormat("en-US", { month: style, timeZone: "UTC" }).format(
    new Date(`${month}-01`),
  );

/** The oldest surviving record is one total for March 19 to April 10, so the
 *  first two token months are cut there and not at the month's end. */
const TOKEN_PERIODS: Record<string, { name: string; label: string }> = {
  "2026-03": { name: "March 19 to April 10, 2026", label: "Mar 19 to\nApr 10" },
  "2026-04": { name: "April 11 to 30, 2026", label: "Apr" },
};

export function calendarPeriod(month: string): { name: string; label: string } {
  const year = month.slice(0, 4);
  const january = month.endsWith("-01");
  return {
    name: `${monthName(month, "long")} ${year}`,
    label: `${monthName(month, "short")}${january ? `\n${year}` : ""}`,
  };
}

export function tokenPeriod(month: string): { name: string; label: string } {
  return TOKEN_PERIODS[month] ?? calendarPeriod(month);
}

/** The last day the figures cover, as "2026-12-31" and "December 31, 2026". */
export function lastDay({ months }: Figures): { iso: string; name: string } {
  const [year, m] = months[months.length - 1].month.split("-").map(Number);
  const day = new Date(Date.UTC(year, m, 0));
  return {
    iso: day.toISOString().slice(0, 10),
    name: new Intl.DateTimeFormat("en-US", {
      dateStyle: "long",
      timeZone: "UTC",
    }).format(day),
  };
}

const UNITS = [
  [1e9, "billion", "B"],
  [1e6, "million", "M"],
  [1e3, "thousand", "K"],
] as const;

/** 12715091058 as "12.7 billion", or "12.7B" where space is short. */
export function formatTokens(n: number, short = false): string {
  // Just under a unit rounds up into it: "1.0 billion", never "1000 million".
  const [size, word, letter] = UNITS.find(([s]) => n >= s * 0.9995) ?? [
    1,
    "",
    "",
  ];
  const scaled = n / size;
  const digits =
    size === 1e9 || (size === 1e6 && scaled < 10)
      ? scaled.toFixed(1)
      : scaled.toFixed(0);
  if (short) return `${digits}${letter}`;
  return word ? `${digits} ${word}` : digits;
}

export const figures = readFigures(saved);
