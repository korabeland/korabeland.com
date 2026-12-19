import { describe, expect, it } from "vitest";
import {
  formatMonthSpan,
  formatSpan,
  listProjects,
  mapMetrics,
  projectHref,
  projectStatus,
  projectStatusLabel,
  type RawOutcomeMetric,
  readProject,
} from "@/lib/projects";

describe("collection-driven project statuses", () => {
  it("marks a project shipped when its collection label says Shipped", () => {
    const project = { shippedAt: null, statusLabel: "Shipped" };
    expect(projectStatus(project)).toBe("shipped");
    expect(projectStatusLabel(project)).toBe("Shipped");
  });

  it("preserves the collection's lead scoring handover label", () => {
    const project = {
      shippedAt: null,
      statusLabel: "Designed and handed over, August 2026",
    };
    expect(projectStatus(project)).toBe("in-flight");
    expect(projectStatusLabel(project)).toBe(
      "Designed and handed over, August 2026",
    );
  });

  it("keeps a handed-over project in flight until it has shipped", () => {
    const project = { shippedAt: null, statusLabel: "Handed over" };
    expect(projectStatus(project)).toBe("in-flight");
    expect(projectStatusLabel(project)).toBe("Handed over");
  });

  it("uses the ship date when a collection has no explicit status label", () => {
    const project = { shippedAt: "2025-11-13", statusLabel: "" };
    expect(projectStatus(project)).toBe("shipped");
    expect(projectStatusLabel(project)).toBe("shipped");
  });
});

function metric(overrides: Partial<RawOutcomeMetric> = {}): RawOutcomeMetric {
  return {
    value: "42",
    label: "Some metric",
    provenance: "Measured over Q1, self-reported from the CRM export.",
    ...overrides,
  };
}

describe("mapMetrics — happy path", () => {
  it("carries value, label, and provenance through for every metric", () => {
    const raw: RawOutcomeMetric[] = [
      metric({
        value: "10",
        label: "Dimensions compared",
        provenance: "Ten criteria scored jointly with engineering.",
      }),
      metric({
        value: "2 months",
        label: "Pilot window",
        provenance: "Planned duration as scoped at launch.",
      }),
    ];
    expect(mapMetrics("ai-sms-pilot", raw)).toEqual([
      {
        value: "10",
        label: "Dimensions compared",
        provenance: "Ten criteria scored jointly with engineering.",
      },
      {
        value: "2 months",
        label: "Pilot window",
        provenance: "Planned duration as scoped at launch.",
      },
    ]);
  });

  it("trims surrounding whitespace from provenance", () => {
    const raw = [metric({ provenance: "  spaced out  " })];
    expect(mapMetrics("lead-scoring", raw)[0].provenance).toBe("spaced out");
  });
});

describe("mapMetrics — error path (AE4 enforcement)", () => {
  it("throws when a metric's provenance is missing (null)", () => {
    const raw = [metric({ label: "Stakeholders aligned", provenance: null })];
    expect(() => mapMetrics("lead-scoring", raw)).toThrow(
      'Metric "Stakeholders aligned" in project "lead-scoring" is missing provenance (AE4: no metric ships without provenance).',
    );
  });

  it("throws when a metric's provenance is an empty string", () => {
    const raw = [metric({ label: "Dataset assembled", provenance: "" })];
    expect(() => mapMetrics("lead-scoring", raw)).toThrow(
      'Metric "Dataset assembled" in project "lead-scoring" is missing provenance (AE4: no metric ships without provenance).',
    );
  });

  it("throws when a metric's provenance is whitespace-only", () => {
    const raw = [
      metric({ label: "Vendor cost difference", provenance: "   " }),
    ];
    expect(() => mapMetrics("ai-sms-pilot", raw)).toThrow(
      'Metric "Vendor cost difference" in project "ai-sms-pilot" is missing provenance (AE4: no metric ships without provenance).',
    );
  });
});

describe("projectHref — category routing", () => {
  it("routes work projects under /work", () => {
    expect(projectHref({ slug: "lead-scoring", category: "work" })).toBe(
      "/work/lead-scoring",
    );
  });

  it("routes side projects under /lab", () => {
    expect(projectHref({ slug: "perian", category: "side" })).toBe(
      "/lab/perian",
    );
  });
});

describe("projectStatusLabel — specific completion copy", () => {
  it("uses an explicit label when a project has a more precise state", () => {
    expect(
      projectStatusLabel({
        shippedAt: null,
        statusLabel: "Designed and handed over, August 2026",
      }),
    ).toBe("Designed and handed over, August 2026");
  });

  it("keeps the standard status labels as the fallback", () => {
    expect(projectStatusLabel({ shippedAt: null, statusLabel: "" })).toBe(
      "in flight",
    );
    expect(
      projectStatusLabel({ shippedAt: "2025-11-13", statusLabel: "" }),
    ).toBe("shipped");
  });
});

describe("formatSpan — fact-strip duration", () => {
  it("returns empty when there is no start date", () => {
    expect(formatSpan(null, null)).toBe("");
    expect(formatSpan(null, "2026-07-05")).toBe("");
  });

  it("returns the start year alone while unshipped", () => {
    expect(formatSpan("2026-04-01", null)).toBe("2026");
  });

  it("counts whole months within one year", () => {
    expect(formatSpan("2026-04-01", "2026-07-05")).toBe("2026 · 3 months");
  });

  it("floors at 1 month for a same-month ship", () => {
    expect(formatSpan("2026-07-01", "2026-07-20")).toBe("2026 · 1 month");
  });

  it("renders a year range when the span crosses years", () => {
    expect(formatSpan("2025-11-13", "2026-01-10")).toBe("2025–2026 · 2 months");
  });

  it("keeps boundary dates in their own year regardless of timezone", () => {
    // A date-only string fed to `new Date()` is UTC midnight; local getters
    // in a negative-offset zone would pull these into the prior day/year.
    expect(formatSpan("2026-01-01", null)).toBe("2026");
    expect(formatSpan("2025-12-15", "2026-01-01")).toBe("2025–2026 · 1 month");
  });

  it("formats month-and-year ranges in UTC", () => {
    expect(formatMonthSpan("2025-10-01", "2026-08-01")).toBe(
      "October 2025 to August 2026",
    );
    expect(formatMonthSpan("2026-01-12", "2026-09-01")).toBe(
      "January 2026 to September 2026",
    );
  });
});

describe("nextProject chain integrity", () => {
  it("keeps the changed lab links pointed at their intended entries", async () => {
    const projects = await listProjects();
    const bySlug = new Map(projects.map((project) => [project.slug, project]));

    for (const [slug, nextSlug] of [
      ["personal-os", "relocation-playbook"],
      ["relocation-playbook", "perian"],
    ]) {
      const project = bySlug.get(slug);
      const nextProject = bySlug.get(nextSlug);
      expect(project?.nextProject).toBe(nextSlug);
      expect(nextProject?.category).toBe("side");
      expect(nextProject && projectHref(nextProject)).toBe(`/lab/${nextSlug}`);
    }
  });
});

describe("project listing titles", () => {
  it("keeps listing titles separate from case-study titles", async () => {
    const projects = await listProjects();
    const bySlug = new Map(projects.map((project) => [project.slug, project]));

    expect(bySlug.get("call-tiering")).toMatchObject({
      title: "From Coverage to Intent-based Dialling",
      listingTitle: "Call Tiering: cutting calls to low-intent leads",
    });
    expect(bySlug.get("lead-scoring")).toMatchObject({
      title: "Precision Dialling via Predictive Modelling",
      listingTitle: "Lead Scoring: designing a score for each lead",
    });
    expect(bySlug.get("ai-sms-pilot")).toMatchObject({
      title: "AI SMS Pilot: running a pilot from end to end",
      listingTitle: "AI SMS Pilot: launching custom texting agents",
    });
  });

  it("uses the project title when no listing title is set", async () => {
    const projects = await listProjects();
    const project = projects.find((entry) => entry.slug === "perian");
    expect(project).toBeDefined();
    if (!project) {
      throw new Error('Expected "perian" project fixture to exist');
    }
    expect(project.listingTitle).toBe(project.title);
  });
});

describe("relocation-playbook lab entry", () => {
  it("uses the lab route and carries the approved span and stack", async () => {
    const project = await readProject("relocation-playbook");
    expect(project).not.toBeNull();
    expect(project?.category).toBe("side");
    expect(project?.stack).toBe(
      "Markdown files · Claude Code · Notion · Calendar",
    );
    expect(project?.startedAt).toBe("2026-03-01");
    expect(project?.shippedAt).toBe("2026-09-03");
    expect(
      formatSpan(project?.startedAt ?? null, project?.shippedAt ?? null),
    ).toBe("2026 · 6 months");
    expect(projectHref({ slug: "relocation-playbook", category: "side" })).toBe(
      "/lab/relocation-playbook",
    );
  });
});
