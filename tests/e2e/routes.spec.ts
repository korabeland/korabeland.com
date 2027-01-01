import { expect, test } from "@playwright/test";
import { labTools } from "../../src/lib/lab-tools";
import {
  postRoutesSync,
  projectRoutesSync,
  staticRoutes,
} from "../lib/collection-routes";

// Every published project/post route, derived from the same content the site
// reads — so a new case study or post gets at least generic coverage below
// without a spec edit. lead-scoring, ai-sms-pilot, and cognitive-debt keep their
// route-specific assertions further down and are excluded from the generic
// loops to avoid double-testing the same route. Sync (not the async
// reader-based helper): Playwright transforms spec files to CJS, where a
// top-level `await` throws at collect time.
const allProjectRoutes = projectRoutesSync().map((entry) => entry.path);
// Work case studies (/work/<slug>) and lab tinkering (/lab/<slug>) are
// separate indexes and never share a list — split the enumeration so each
// index's row count is asserted against its own category.
const workProjectRoutes = allProjectRoutes.filter((p) =>
  p.startsWith("/work/"),
);
const labProjectRoutes = allProjectRoutes.filter((p) => p.startsWith("/lab/"));
const allPostRoutes = postRoutesSync().map((entry) => entry.path);
const SPOT_CHECKED_PROJECT_ROUTES = new Set([
  "/work/call-tiering",
  "/work/lead-scoring",
  "/work/ai-sms-pilot",
]);
const SPOT_CHECKED_POST_ROUTES = new Set(["/notes/cognitive-debt"]);

// /404 — unknown route serves OffTrail component with HTTP 404
test("/nonexistent route returns 404 with OffTrail component", async ({
  page,
}) => {
  const response = await page.goto("/this-path-does-not-exist-xyz");
  expect(response?.status()).toBe(404);
  await expect(page.locator(".off-trail")).toBeVisible();
  await expect(page.locator("h1#off-trail-title")).toHaveText(
    "This page does not exist.",
  );
});

// / renders the opening, then the outcome ledger, lab and close.
test("/ renders the home page", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1#hero-heading")).toContainText("scale");
  // Intent: search results show the same message as the introduction.
  const introduction = await page.locator(".hero-sub").innerText();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    introduction,
  );
  await expect(page.locator("#ledger-heading")).toContainText("outcome ledger");
  // U8 curation: home features exactly three case studies. Scoped to the work
  // ledger section — the separate lab band below renders its own .ledger-row
  // items, so an unscoped count would include them.
  await expect(
    page.locator('section[aria-labelledby="ledger-heading"] .ledger-row'),
  ).toHaveCount(3);
  const homeRows = page.locator(
    'section[aria-labelledby="ledger-heading"] .ledger-row',
  );
  await expect(homeRows.nth(0).locator("a")).toHaveAttribute(
    "href",
    "/work/call-tiering",
  );
  await expect(homeRows.nth(0).locator(".ledger-metric")).toHaveText(
    "Less than 1%",
  );
  await expect(homeRows.nth(1).locator("a")).toHaveAttribute(
    "href",
    "/work/lead-scoring",
  );
  await expect(homeRows.nth(1).locator(".ledger-datum")).toHaveText(
    "Prepared a dataset of about 600k leads for a tested scoring model.",
  );
  await expect(homeRows.nth(2).locator("a")).toHaveAttribute(
    "href",
    "/work/ai-sms-pilot",
  );
  await expect(homeRows.nth(2).locator(".ledger-metric")).toHaveText("36%");
  await expect(homeRows.locator(".statuschip")).toHaveCount(0);
  await expect(page.locator('a.section-more[href="/work"]')).toBeVisible();
  // Lab band: a separate section, one row per side project, its own more-link
  // to /lab — never interleaved with the work ledger.
  await expect(
    page.locator('section[aria-labelledby="lab-heading"] .ledger-row'),
  ).toHaveCount(labProjectRoutes.length);
  await expect(
    page.locator('section[aria-labelledby="lab-heading"] .statuschip').first(),
  ).toBeVisible();
  await expect(page.locator('a.section-more[href="/lab"]')).toBeVisible();
  // Intent: work proof sits right below the opening.
  await expect(page.locator(".home > section").first()).toHaveAttribute(
    "aria-labelledby",
    "ledger-heading",
  );
  await expect(page.locator("#close-heading")).toContainText(
    "The short version",
  );
});

// Pascal's Nebula video is silent; a visible text description sits beside the
// player and links to it via aria-describedby for assistive technology.
test("/notes/pascals-nebula pairs the silent video with a visible linked text description", async ({
  page,
}) => {
  await page.goto("/notes/pascals-nebula");
  const figure = page.locator("figure.hero--video");
  const video = figure.locator("video.hero-video");
  await expect(video).toBeVisible();

  const describedBy = await video.getAttribute("aria-describedby");
  expect(describedBy).toBeTruthy();

  const caption = figure.locator(`figcaption#${describedBy}`);
  await expect(caption).toBeVisible();
  const text = (await caption.textContent()) ?? "";
  expect(text).toContain("72 captures");
  expect(text).toContain("80,767 words");
  expect(text).toContain("31 sources");
  expect(text).toContain("100 days");
  expect(text).toContain("Agentic Engineering");
  expect(text).toContain("AI Fluency");
  expect(text).toContain("AI-Native Companies");
  expect(text).toContain("Memory & Knowledge");
  expect(text).toContain("Evals & Quality");
  expect(text).toContain("Skills");
  // Fixed voice rule: no em dashes, en dashes, or spaced hyphens as dashes.
  expect(text).not.toContain("\u2014");
  expect(text).not.toContain("\u2013");
  expect(text).not.toContain(" - ");
});

// /work — case-study index renders the ledger with real project rows.
test("/work renders the case-study index", async ({ page }) => {
  const response = await page.goto("/work");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.work-title")).toHaveText("Case studies.");
  await expect(page.locator('a[href="/work/lead-scoring"]')).toBeVisible();
  await expect(
    page.locator('.ledger a[href="/work/call-tiering"]'),
  ).toBeVisible();
  await expect(page.locator('a[href="/work/ai-sms-pilot"]')).toBeVisible();
  await expect(page.locator(".ledger .statuschip")).toHaveCount(0);
  // /work stays the FULL work index — every published case study gets a row
  // (home curates to three; this page must not). Work category only: side
  // projects live at /lab and never appear here.
  await expect(page.locator(".ledger-row")).toHaveCount(
    workProjectRoutes.length,
  );
});

// /lab: what the lab is, then each side project and tool once, under a topic,
// with its kind. Source: the owner's ask to rethink the page.
test("/lab explains itself, then lists each entry once with its kind", async ({
  page,
}) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    const response = await page.goto("/lab");
    expect(response?.status()).toBe(200);
    const intro = await page.locator(".lab-head").boundingBox();
    const first = await page.locator(".lab-group").first().boundingBox();
    expect(intro && first && intro.y + intro.height <= first.y).toBe(true);
  }
  const entries = page.locator(".lab-group a");
  await expect(entries).toHaveCount(labProjectRoutes.length + labTools.length);
  for (const route of labProjectRoutes) {
    const link = page.locator(`.lab-group a[href="${route}"]`);
    await expect(link).toHaveCount(1);
    const entry = page.locator(".pick, .rest li").filter({
      has: page.locator(`a[href="${route}"]`),
    });
    await expect(entry.locator(".kind")).toHaveText("Case study");
    await expect(entry.locator(".statuschip")).toHaveText(/Shipped|In flight/);
  }
  for (const tool of labTools) {
    const entry = page
      .locator(".pick, .rest li")
      .filter({ has: page.locator(`a[href="${tool.href}"]`) });
    await expect(entry.locator(".kind")).toHaveText(
      tool.href.startsWith("https://") ? "Code" : "Interactive",
    );
  }
  // Hard split: no work case study leaks onto /lab.
  await expect(page.locator('.lab a[href^="/work/"]')).toHaveCount(0);
});

test("/lab/relocation-playbook renders the five inline diagrams without overflow on phone or desktop in both shifts", async ({
  page,
}) => {
  for (const shift of ["night", "day"] as const) {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      const response = await page.goto(
        `/lab/relocation-playbook?shift=${shift}`,
      );
      expect(response?.status()).toBe(200);
      const diagrams = page.locator("figure.reloc-diagram");
      await expect(diagrams).toHaveCount(5);
      for (let i = 0; i < 5; i++) {
        const diagram = diagrams.nth(i);
        await expect(diagram).toBeVisible();
        const box = await diagram.boundingBox();
        expect(box).not.toBeNull();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
      }
    }
  }
  await expect(page.locator(".strip")).toHaveCount(0);
  await expect(page.locator(".head-meta .statuschip")).toHaveText("Shipped");
  await expect(
    page.locator('a[href="https://github.com/korabeland/relocation-playbook"]'),
  ).toBeVisible();
  await expect(
    page.locator(
      'a[href="https://github.com/korabeland/relocation-playbook/blob/main/docs/case-study.md"]',
    ),
  ).toBeVisible();
});

// Both linked case studies render their expected shared detail fields.
test("/work/call-tiering renders the Call Tiering case study", async ({
  page,
}) => {
  const response = await page.goto("/work/call-tiering");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.head-title")).toHaveText(
    "From Coverage to Intent-based Dialling",
  );
  await expect(page.locator(".series-line")).toHaveText(
    "Call Tiering and Lead Scoring",
  );
  await expect(page.locator(".statuschip")).toHaveCount(0);
  await expect(
    page.locator(".fact-label", { hasText: /^status$/ }),
  ).toHaveCount(0);
});

test("/work/lead-scoring renders the case study detail", async ({ page }) => {
  const response = await page.goto("/work/lead-scoring");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.head-title")).toHaveText(
    "Precision Dialling via Predictive Modelling",
  );
  await expect(page.locator(".series-line")).toHaveText(
    "Call Tiering and Lead Scoring",
  );
  await expect(page.locator(".statuschip")).toHaveCount(0);
  await expect(page.locator(".prose")).toContainText(
    "handed IT the brief, design, SQL reference, dataset and the data scientist's deck",
  );
});

// /work/ai-sms-pilot — second case study, same layout.
test("/work/ai-sms-pilot renders the case study detail", async ({ page }) => {
  const response = await page.goto("/work/ai-sms-pilot");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.head-title")).toContainText(
    "AI SMS Pilot: running a pilot from end to end",
  );
  await expect(page.locator(".head-meta .statuschip")).toHaveCount(0);
  await expect(page.locator(".fact-label", { hasText: "status" })).toHaveCount(
    0,
  );
});

// Generic coverage for every project route not already spot-checked above —
// the floor every case study must clear: it renders, and the case-study
// detail shell (title + at least one fact chip) is present.
for (const route of allProjectRoutes) {
  if (SPOT_CHECKED_PROJECT_ROUTES.has(route)) continue;
  test(`${route} renders the case study detail`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1.head-title")).toBeVisible();
    if (route.startsWith("/lab/")) {
      await expect(page.locator(".statuschip")).toBeVisible();
    } else {
      await expect(page.locator(".statuschip")).toHaveCount(0);
    }
  });
}

// /about — career narrative page.
test("/about renders the about page", async ({ page }) => {
  const response = await page.goto("/about");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.about-title")).toContainText(
    "Turning ambiguous problems into systems",
  );
});

// Notes are hidden: they open only from a direct link, so no other page may
// point a visitor at them.
test("no public page links to the hidden notes", async ({ request }) => {
  const pages = [...staticRoutes, ...allProjectRoutes].filter(
    (path) => path !== "/notes",
  );
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    expect
      .soft(html, path)
      .not.toMatch(
        /href="(?:https:\/\/korabeland\.com)?\/notes(?:[/?#][^"]*)?"/,
      );
  }
});

// /notes — field notes index renders the title and at least the cognitive-debt
// row.
test("/notes renders the field notes index", async ({ page }) => {
  const response = await page.goto("/notes");
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1.title")).toContainText("Field notes");
  await expect(page.locator(`a[href="/notes/cognitive-debt"]`)).toBeVisible();
});

// /notes/cognitive-debt — reading-room page renders the post title and the body
// prose container.
test("/notes/cognitive-debt renders in the reading room", async ({ page }) => {
  const response = await page.goto("/notes/cognitive-debt");
  expect(response?.status()).toBe(200);
  await expect(page.locator("article.reading-room h1.title")).toContainText(
    "Cognitive Debt",
  );
  await expect(page.locator(".post-body")).toBeVisible();
});

// Generic coverage for every post route not already spot-checked above.
for (const route of allPostRoutes) {
  if (SPOT_CHECKED_POST_ROUTES.has(route)) continue;
  test(`${route} renders in the reading room`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("article.reading-room h1.title")).toBeVisible();
    await expect(page.locator(".post-body")).toBeVisible();
  });
}

// /colophon — build log + tools.
test("/colophon renders the colophon page", async ({ page }) => {
  const response = await page.goto("/colophon");
  expect(response?.status()).toBe(200);
  await expect(page.locator("article.colophon h1")).toContainText("Colophon");
});

// /projects and /projects/[slug] redirect to their /work equivalents.
test("/projects redirects to /work", async ({ page }) => {
  const response = await page.goto("/projects");
  expect(response?.status()).toBe(200); // after following the redirect
  expect(new URL(page.url()).pathname).toBe("/work");
});

test("/projects/lead-scoring redirects to /work/lead-scoring", async ({
  page,
}) => {
  const response = await page.goto("/projects/lead-scoring");
  expect(response?.status()).toBe(200); // after following the redirect
  expect(new URL(page.url()).pathname).toBe("/work/lead-scoring");
});

// The two projects reclassified as lab keep their old /work URLs alive via
// 301s (astro.config.mjs) — a published link must not 404 after the split.
const MOVED_TO_LAB = [
  { from: "/work/perian", to: "/lab/perian" },
  { from: "/work/personal-os", to: "/lab/personal-os" },
] as const;

const REPLACED_CASE_STUDY_ROUTES = [
  { from: "/work/intent-tiers", to: "/work/call-tiering" },
  { from: "/work/call-tier-discipline", to: "/work/call-tiering" },
  { from: "/work/chat-capture-gap", to: "/work/ai-chatbot#capture-gap" },
] as const;

for (const { from, to } of REPLACED_CASE_STUDY_ROUTES) {
  test(`${from} permanently redirects to ${to}`, async ({ request }) => {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(to);
  });
}

for (const { from, to } of MOVED_TO_LAB) {
  test(`${from} redirects to ${to}`, async ({ page }) => {
    const response = await page.goto(from);
    expect(response?.status()).toBe(200); // after following the redirect
    expect(new URL(page.url()).pathname).toBe(to);
  });
}

// /off-trail?from= label variants — only known destinations (`notes`,
// `work`) render a subline; anything else falls back to the generic copy.
const FROM_CASES = [
  { slug: "notes", label: "field notes: not live yet" },
  { slug: "work", label: "case studies: not live yet" },
] as const;

for (const { slug, label } of FROM_CASES) {
  test(`/off-trail?from=${slug} shows correct destination label`, async ({
    page,
  }) => {
    await page.goto(`/off-trail?from=${slug}`);
    await expect(page.locator(".subline")).toHaveText(label);
  });
}

test("/off-trail with an unknown from= value falls back to generic copy", async ({
  page,
}) => {
  await page.goto("/off-trail?from=work-with-me");
  await expect(page.locator(".subline")).toHaveCount(0);
  await expect(page.locator(".dek")).toContainText("This page does not exist");
});

// The header rail is identical on every page: the wordmark, the contact CTA,
// the page links and the shift toggle, with no logo or badge. About shows the
// shift-aware portrait.
test("about renders the portrait and header rail", async ({ page }) => {
  await page.goto("/about");
  // Portrait swaps with the shift: night (this test's pinned palette) shows
  // the night variant; the day variant is present but hidden until day.
  await expect(page.locator(".about-portrait .portrait-night")).toBeVisible();
  await expect(page.locator(".about-portrait .portrait-day")).toBeHidden();
  // Logo/badge removed from the rail; the toggle sits after the page links.
  await expect(page.locator(".chrome-mark, .chrome-badge")).toHaveCount(0);
  await expect(page.locator(".chrome-nav-row .shift-toggle")).toBeVisible();
});

test("header shows the contact CTA and shift toggle", async ({ page }) => {
  await page.goto("/work");
  const cta = page.locator(".chrome-cta");
  await expect(cta).toBeVisible();
  await cta.click();
  const panel = page.locator(".chrome-contact-panel");
  await expect(panel).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "hello@korabeland.com" }),
  ).toHaveAttribute("href", "mailto:hello@korabeland.com");
  await expect(panel.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/korabeland",
  );
  await expect(page.locator(".chrome-nav-row .shift-toggle")).toBeVisible();
});

const NAV_ACTIVE_CASES = [
  { path: "/work", href: "/work" },
  { path: "/lab", href: "/lab" },
  { path: "/notes", href: null },
  { path: "/about", href: "/about" },
  { path: "/colophon", href: null },
] as const;

for (const { path, href } of NAV_ACTIVE_CASES) {
  test(`nav active state: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (href === null) {
      await expect(
        page.locator('.chrome-nav a[aria-current="page"]'),
      ).toHaveCount(0);
      await expect(page.locator('footer a[href="/colophon"]')).toBeVisible();
    } else {
      const activeLink = page.locator(`.chrome-nav a[href="${href}"]`);
      await expect(activeLink).toHaveClass(/is-active/);
      await expect(activeLink).toHaveAttribute("aria-current", "page");
    }
  });
}

// The authored experience collection lives on About so Home stays concise.
test("About renders the authored experience collection and Home stays concise", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".experience-section")).toHaveCount(0);
  await page.goto("/about");
  await expect(page.locator("#experience-heading")).toBeVisible();
  await expect(page.locator(".experience-row")).toHaveCount(5);
});

// U2 — dev-only preview renders ExperienceLedger against fixtures so the section
// markup is covered without committing content. AE1: a testimonial element
// appears only for a role that has one.
test("/dev/experience-preview renders roles, a current chip, and conditional testimonials", async ({
  page,
}) => {
  const response = await page.goto("/dev/experience-preview");
  expect(response?.status()).toBe(200);
  await expect(page.locator(".experience-row")).toHaveCount(2);
  await expect(
    page.locator(".experience-row").first().locator(".statuschip"),
  ).toContainText("Current");
  await expect(page.locator(".experience-period").first()).toHaveText(
    "2021–present",
  );
  // AE1: only the role with a testimonial renders a testimonial element.
  await expect(page.locator(".experience-testimonial")).toHaveCount(1);
  await expect(page.locator(".experience-metric")).toHaveText([
    "30–50%",
    "four",
  ]);
});

// The authored skills singleton now renders on About.
test("about page renders the authored skills singleton", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator("#skills-heading")).toBeVisible();
  await expect(page.locator(".skills-cat")).toHaveCount(5);
  await expect(page.locator(".skills-cert")).toHaveCount(6);
});

// U3 — dev-only preview renders SkillsSection against a fixture.
test("/dev/skills-preview renders categories and certifications", async ({
  page,
}) => {
  const response = await page.goto("/dev/skills-preview");
  expect(response?.status()).toBe(200);
  await expect(page.locator("#skills-heading")).toBeVisible();
  await expect(page.locator(".skills-cat")).not.toHaveCount(0);
  await expect(page.locator(".skills-cert")).not.toHaveCount(0);
  await expect(page.getByText("SQL, Python", { exact: false })).toBeVisible();
});

// U6 — a tailored page renders for a known slug, assembled from the pool with
// case-study exits (AE4), and carries the noindex directive.
test("/for/demo renders the tailored page with its case-study exits", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const response = await page.goto("/for/demo");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Prepared for Demo Company",
  );
  await expect(page.locator('a[href="/work/lead-scoring"]')).toBeVisible();
  await expect(page.locator('a[href="/work/ai-sms-pilot"]')).toBeVisible();
  await expect(page.locator(".tailored .statuschip")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

// U6 — an unknown /for/ slug falls through to the prerendered 404 (off-trail); the
// stale-link answer after a page is deleted (F3).
test("/for/nonexistent-xyz returns 404 via the off-trail page", async ({
  page,
}) => {
  const response = await page.goto("/for/nonexistent-xyz");
  expect(response?.status()).toBe(404);
  await expect(page.locator(".off-trail")).toBeVisible();
});

// U6 — tailored pages are unlisted: nothing on the site links into /for/.
test("no navigation links point into /for/", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href^="/for/"]')).toHaveCount(0);
});

// robots.txt must block /dev/ and /keystatic
test("robots.txt disallows /dev/ and /keystatic", async ({ request }) => {
  const resp = await request.get("/robots.txt");
  expect(resp.status()).toBe(200);
  const text = await resp.text();
  expect(text).toContain("Disallow: /dev/");
  expect(text).toContain("Disallow: /keystatic");
});

// llms.txt advertises routes to LLM crawlers; every concrete path it names must
// resolve (no 404). Guards against the file drifting back to phantom routes
// (/now, /contact, /resume.json) or naming a page that later gets renamed.
test("llms.txt references only routes that resolve", async ({ request }) => {
  const resp = await request.get("/llms.txt");
  expect(resp.status()).toBe(200);
  const text = await resp.text();
  // Markdown links like "[Work](https://korabeland.com/work)". Take the path of
  // each same-site link; the llms.txt spec asks for real URLs, not bare paths.
  const paths = [
    ...text.matchAll(/\]\(https:\/\/korabeland\.com(\/[^)\s]*)?\)/g),
  ].map((m) => m[1] ?? "/");
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    const routeResp = await request.get(path);
    expect(
      routeResp.status(),
      `llms.txt route ${path} should not 404`,
    ).not.toBe(404);
  }
});

// sitemap must not expose /dev/ paths (build-time output — available in CI/after build)
test("sitemap-0.xml contains no /dev/ URLs", async ({ request }) => {
  const indexResp = await request.get("/sitemap-index.xml");
  if (indexResp.status() !== 200) {
    test.skip(true, "Sitemap not available in dev mode (build-time only)");
    return;
  }
  const sitemapResp = await request.get("/sitemap-0.xml");
  expect(sitemapResp.status()).toBe(200);
  const xml = await sitemapResp.text();
  expect(xml).not.toContain("/dev/");
});
