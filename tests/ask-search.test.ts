// @vitest-environment node
import { describe, expect, it } from "vitest";
import { EXAMPLE_QUESTIONS } from "@/lib/ask/panel-copy";
import { buildIndex, search, stem, tokenize } from "@/lib/ask/search";
import { buildSiteCorpus } from "@/lib/ask/site";
import type { CorpusPassage } from "@/lib/ask/types";

const passage = (
  id: string,
  text: string,
  over: Partial<CorpusPassage> = {},
): CorpusPassage => ({
  id,
  route: `/work/${id}`,
  anchor: "",
  sectionTitle: id,
  kind: "project",
  text,
  ...over,
});

describe("tokenize and stem", () => {
  it("drops apostrophes and punctuation", () => {
    expect(tokenize("Pascal's Nebula, 27.8%!")).toEqual([
      "pascals",
      "nebula",
      "27",
      "8",
    ]);
  });
  it("brings word forms together", () => {
    expect(stem("tiers")).toBe(stem("tiering"));
    expect(stem("scoring")).toBe(stem("scored"));
    expect(stem("scoring")).toBe(stem("score"));
    expect(stem("companies")).toBe("company");
  });
});

describe("search over fixtures", () => {
  const index = buildIndex([
    passage(
      "a",
      "The decile model scores each lead on its expected conversion.",
    ),
    passage("b", "Paid search cost per lead fell by half."),
    passage("c", "Based in Washington, DC.", {
      route: "/about",
      anchor: "close",
      sectionTitle: "Location and citizenship",
      kind: "status",
    }),
  ]);

  it("ranks the passage that holds the words first", () => {
    const outcome = search(index, "how does the decile model score leads?");
    expect(outcome.status).toBe("results");
    expect(outcome.hits[0].id).toBe("a");
  });

  it("builds a citation with the anchor when the page has one", () => {
    const outcome = search(index, "where do you live");
    expect(outcome.status).toBe("results");
    expect(outcome.hits[0].href).toBe("/about#close");
    expect(outcome.hits[0]).not.toHaveProperty("text");
  });

  it("falls back for an empty question, stop words only, or unknown words", () => {
    for (const q of ["", "   ", "what is the", "favourite pizza topping"]) {
      expect(search(index, q).status, q).toBe("fallback");
    }
  });

  it("treats inherited object names as words without synonyms", () => {
    expect(search(index, "What is a constructor?").status).toBe("fallback");
  });

  it("falls back when under half of the question's words appear together", () => {
    expect(search(index, "decile poem about cats").status).toBe("fallback");
  });

  it("marks matched words inside the excerpt", () => {
    const outcome = search(index, "paid search");
    const marked = outcome.hits[0].excerpt
      .filter((p) => p.match)
      .map((p) => p.text.toLowerCase());
    expect(marked).toEqual(expect.arrayContaining(["paid", "search"]));
    expect(outcome.hits[0].excerpt.map((p) => p.text).join("")).toContain(
      "Paid search cost per lead",
    );
  });

  it("returns the same order every time", () => {
    const a = search(index, "lead").hits.map((h) => h.id);
    const b = search(index, "lead").hits.map((h) => h.id);
    expect(a).toEqual(b);
  });

  it("limits long questions rather than failing", () => {
    expect(() => search(index, "lead ".repeat(500))).not.toThrow();
  });
});

describe("search over the live corpus", () => {
  it("finds a supported page for every example question", async () => {
    const { passages } = await buildSiteCorpus();
    const index = buildIndex(passages);
    for (const q of EXAMPLE_QUESTIONS) {
      const outcome = search(index, q);
      expect(outcome.status, q).toBe("results");
    }
  });

  // Call Tiering holds the measured results; Lead Scoring explains the model.
  it.each([
    [EXAMPLE_QUESTIONS[0], "/work/lead-scoring"],
    [EXAMPLE_QUESTIONS[1], "/about#experience-heading"],
    [EXAMPLE_QUESTIONS[2], "/work/ai-sms-pilot"],
    [EXAMPLE_QUESTIONS[3], "/about#skills-heading"],
  ])(
    "example %s puts the page that answers it in the results",
    async (q, href) => {
      const { passages } = await buildSiteCorpus();
      const outcome = search(buildIndex(passages), q);
      expect(outcome.hits.map((h) => h.href)).toContain(href);
    },
  );

  it.each([
    ["Where are you based?", "/about#close"],
    ["What results did the lead scoring project get?", "/work/lead-scoring"],
    ["What is the decile model?", "/work/lead-scoring"],
    ["What is Perian?", "/lab/perian"],
    ["What citizenship do you hold?", "/about#close"],
    ["Which certifications do you hold?", "/about#skills-heading"],
    ["What did you do at Plattform Education?", "/about#experience-heading"],
  ])("puts a relevant source in the top results for %s", async (q, href) => {
    const { passages } = await buildSiteCorpus();
    const outcome = search(buildIndex(passages), q);
    expect(outcome.hits.map((h) => h.href)).toContain(href);
  });

  it.each([
    "What is your favourite pizza topping?",
    "What is the weather in Paris today?",
    "Write me a poem about cats",
  ])("offers reading or contact instead of a weak match for %s", async (q) => {
    const { passages } = await buildSiteCorpus();
    expect(search(buildIndex(passages), q).status).toBe("fallback");
  });

  it("every hit cites a passage that exists in the corpus", async () => {
    const { passages } = await buildSiteCorpus();
    const ids = new Set(passages.map((p) => p.id));
    const outcome = search(buildIndex(passages), "lead scoring decile model");
    for (const hit of outcome.hits) expect(ids.has(hit.id)).toBe(true);
  });

  it("retrieves AI SMS pilot figure facts for the 80/20 split, conversion names, and data boundary", async () => {
    const { passages } = await buildSiteCorpus();
    const byId = new Map(passages.map((p) => [p.id, p]));
    const index = buildIndex(passages);

    const splitResult = search(
      index,
      "What was the allocation split in the AI SMS pilot?",
    );
    expect(splitResult.status).toBe("results");
    const splitHit = splitResult.hits.find((hit) => {
      const excerpt = hit.excerpt.map((part) => part.text).join("");
      return (
        hit.route === "/work/ai-sms-pilot" &&
        excerpt.includes("80/20 random holdout") &&
        excerpt.includes("AI agent 80%") &&
        excerpt.includes("Existing automated SMS 20%")
      );
    });
    expect(splitHit).toBeDefined();

    const conversionResult = search(
      index,
      "What conversion metrics and timing are tracked in the AI SMS pilot?",
    );
    expect(conversionResult.status).toBe("results");
    const conversionHit = conversionResult.hits.find((hit) => {
      const excerpt = hit.excerpt.map((part) => part.text).join("");
      return (
        hit.route === "/work/ai-sms-pilot" &&
        excerpt.includes("Enquiry to SMS re-engagement conversion") &&
        excerpt.includes("SMS re-engagement to booking conversion") &&
        excerpt.includes("Booking to application conversion") &&
        excerpt.includes("Application to enrolment conversion") &&
        excerpt.includes("After a lead enquires") &&
        excerpt.includes("Any time before enrolment") &&
        excerpt.includes("Around day 60")
      );
    });
    const conversionExcerpt = conversionHit?.excerpt
      .map((part) => part.text)
      .join("");
    expect(conversionHit).toBeDefined();
    expect(conversionExcerpt).toContain(
      "Enquiry to SMS re-engagement conversion",
    );
    expect(conversionExcerpt).toContain(
      "SMS re-engagement to booking conversion",
    );
    expect(conversionExcerpt).toContain("After a lead enquires");
    expect(conversionExcerpt).toContain("Booking to application conversion");
    expect(conversionExcerpt).toContain("Any time before enrolment");
    expect(conversionExcerpt).toContain("Around day 60");
    expect(conversionExcerpt).toContain("Application to enrolment conversion");

    const measuredResult = search(index, "How was the AI SMS pilot measured?");
    expect(measuredResult.status).toBe("results");
    const measuredHit = measuredResult.hits.find((hit) => {
      const excerpt = hit.excerpt.map((part) => part.text).join("");
      return (
        hit.route === "/work/ai-sms-pilot" &&
        excerpt.includes("Enquiry to SMS re-engagement conversion") &&
        excerpt.includes("After a lead enquires") &&
        excerpt.includes("Booking to application conversion") &&
        excerpt.includes("Any time before enrolment") &&
        excerpt.includes("Around day 60") &&
        excerpt.includes("Application to enrolment conversion")
      );
    });
    const measuredPassage = byId.get(measuredHit?.id ?? "");
    const measuredExcerpt = measuredHit?.excerpt
      .map((part) => part.text)
      .join("");
    expect(measuredPassage?.sectionTitle).toBe(
      "AI SMS pilot measurement timeline",
    );
    expect(measuredExcerpt).toContain("Enquiry to SMS re-engagement conversion");
    expect(measuredExcerpt).toContain("After a lead enquires");
    expect(measuredExcerpt).toContain("Booking to application conversion");
    expect(measuredExcerpt).toContain("Any time before enrolment");
    expect(measuredExcerpt).toContain("Around day 60");
    expect(measuredExcerpt).toContain("Application to enrolment conversion");

    const boundaryResult = search(
      index,
      "What data did the startup receive in the AI SMS pilot?",
    );
    expect(boundaryResult.status).toBe("results");
    const boundaryHit = boundaryResult.hits.find((hit) => {
      const excerpt = hit.excerpt.map((part) => part.text).join("");
      return (
        hit.route === "/work/ai-sms-pilot" &&
        excerpt.includes("Full CRM record") &&
        excerpt.includes("Only the lead details the agent needs")
      );
    });
    const boundaryPassage = byId.get(boundaryHit?.id ?? "");
    const boundaryExcerpt = boundaryHit?.excerpt
      .map((part) => part.text)
      .join("");
    expect(boundaryPassage?.route).toBe("/work/ai-sms-pilot");
    expect(boundaryPassage?.sectionTitle).toBe(
      "AI SMS pilot: One lead, one route",
    );
    expect(boundaryPassage?.text).toContain("Full CRM record");
    expect(boundaryPassage?.text).toContain(
      "Only the lead details the agent needs",
    );
    expect(boundaryExcerpt).toContain("Full CRM record");
    expect(boundaryExcerpt).toContain("Only the lead details the agent needs");
  });
});
