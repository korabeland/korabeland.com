import { expect, test } from "@playwright/test";
import { STATUS } from "../../src/lib/status";
import { postRoutesSync, projectRoutesSync } from "../lib/collection-routes";

interface SeoRouteCase {
  path: string;
  title: string;
  descriptionFragment: string;
  ogType: string;
  noindex: boolean;
  hasJsonLd?: boolean;
}

// Curated: non-collection pages (no reader to derive from) plus two
// collection-backed pages (call-tiering, lead-scoring, hello-world) kept here deliberately
// so their real, hand-verified copy stays pinned. Every other published
// project/post gets a generic case below instead.
const curatedRoutes: SeoRouteCase[] = [
  {
    path: "/",
    title: "korab eland",
    descriptionFragment:
      "Looking for roles in CX, marketing, product, AI and operations",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/work",
    title: "work · case studies · korab eland",
    descriptionFragment: "Case studies from the field",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/work/call-tiering",
    title: "From Coverage to Intent-based Dialling · case study · korab eland",
    descriptionFragment: "lead volume outgrew what the team could call",
    ogType: "article",
    noindex: false,
    hasJsonLd: true,
  },
  {
    path: "/work/lead-scoring",
    title:
      "Precision Dialling via Predictive Modelling · case study · korab eland",
    descriptionFragment:
      "designed and documented an interpretable lead-scoring model",
    ogType: "article",
    noindex: false,
    hasJsonLd: true,
  },
  {
    path: "/about",
    title: "about · korab eland",
    descriptionFragment:
      "Looking for roles in CX, marketing, product, AI and operations",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/colophon",
    title: "korabeland.com: colophon",
    descriptionFragment: "How korabeland.com was built",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/notes",
    title: "field notes: korabeland.com",
    descriptionFragment: "Field notes on building",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/notes/hello-world",
    title: "Hello World: field notes",
    descriptionFragment: "first post",
    ogType: "article",
    noindex: false,
  },
  {
    path: "/off-trail",
    title: "korabeland.com: page not found",
    descriptionFragment: "This page does not exist",
    ogType: "website",
    noindex: true,
  },
  {
    path: "/for/demo",
    title: "For Demo Company · korab eland",
    descriptionFragment: "prepared for Demo Company",
    ogType: "website",
    noindex: true,
    hasJsonLd: false,
  },
];

const CURATED_PROJECT_SLUGS = new Set(["call-tiering", "lead-scoring"]);
const CURATED_POST_SLUGS = new Set(["hello-world"]);

// Generic cases for every project/post not curated above — the title and
// description convention mirrors src/pages/work/[slug].astro and
// src/pages/notes/[slug].astro exactly (` · case study · korab eland` and
// `: field notes`), so a new case study or post is covered the moment it
// publishes, without a spec edit. Sync (not the async reader-based helper):
// Playwright transforms spec files to CJS, where a top-level `await` throws
// at collect time.
const projects = projectRoutesSync();
const posts = postRoutesSync();

// Content descriptions are prose — a literal `?` or `.` must not act as a
// regex operator when the fragment is compiled with `new RegExp` below.
// Curated fragments above are hand-written and may use regex deliberately.
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const generatedProjectRoutes: SeoRouteCase[] = projects
  .filter((p) => !CURATED_PROJECT_SLUGS.has(p.slug))
  .map((p) => {
    // Work and lab detail pages use different title/description conventions
    // (src/pages/work/[slug].astro vs src/pages/lab/[slug].astro): ` · case
    // study · ` vs ` · lab · `, and the description fallbacks differ too.
    const isLab = p.category === "side";
    return {
      path: p.path,
      title: isLab
        ? `${p.title} · lab · korab eland`
        : `${p.title} · case study · korab eland`,
      descriptionFragment: escapeRegExp(
        p.description ||
          (isLab ? `AI code tinkering: ${p.title}` : `Case study: ${p.title}`),
      ),
      ogType: "article",
      noindex: false,
    };
  });

const generatedPostRoutes: SeoRouteCase[] = posts
  .filter((p) => !CURATED_POST_SLUGS.has(p.slug))
  .map((p) => ({
    path: p.path,
    title: `${p.title}: field notes`,
    descriptionFragment: escapeRegExp(
      p.description || `Field note: ${p.title}`,
    ),
    ogType: "article",
    noindex: false,
  }));

const routes: SeoRouteCase[] = [
  ...curatedRoutes,
  ...generatedProjectRoutes,
  ...generatedPostRoutes,
];

for (const route of routes) {
  const hasJsonLd = "hasJsonLd" in route ? route.hasJsonLd : true;
  test(`SEO head: ${route.path}`, async ({ page }) => {
    await page.goto(route.path);

    // <title>
    await expect(page).toHaveTitle(route.title);

    // meta description
    const description = page.locator('meta[name="description"]');
    await expect(description).toHaveAttribute(
      "content",
      new RegExp(route.descriptionFragment),
    );

    // Open Graph
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      route.title,
    );
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute("content", new RegExp(route.descriptionFragment));
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      route.ogType,
    );
    // og:url reflects the current request URL (localhost in dev, production in prod)
    const ogUrl = await page
      .locator('meta[property="og:url"]')
      .getAttribute("content");
    expect(ogUrl).toBeTruthy();
    const ogUrlObj = new URL(ogUrl ?? "");
    expect(ogUrlObj.pathname).toBe(route.path);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      "content",
      "korabeland.com",
    );

    // OG image: every page falls back to the site-wide /og.png
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /og\.png/,
    );

    // Twitter Card — large image card, since every page now carries og:image
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      "content",
      route.title,
    );
    await expect(
      page.locator('meta[name="twitter:description"]'),
    ).toHaveAttribute("content", new RegExp(route.descriptionFragment));

    // JSON-LD present and valid (all routes except the known gap above)
    const jsonLdScript = page.locator('script[type="application/ld+json"]');
    if (hasJsonLd) {
      await expect(jsonLdScript).toHaveCount(1);
      const jsonLdText = await jsonLdScript.textContent();
      expect(() => JSON.parse(jsonLdText ?? "")).not.toThrow();
      const jsonLd = JSON.parse(jsonLdText ?? "{}");
      expect(jsonLd["@context"]).toBe("https://schema.org");
    } else {
      await expect(jsonLdScript).toHaveCount(0);
    }

    // noindex guard
    if (route.noindex) {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
    } else {
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    }
  });
}

test("canonical and og:url omit presentation query parameters", async ({
  page,
}) => {
  for (const [path, expectedPath] of [
    ["/?shift=day", "/"],
    ["/off-trail?from=notes&shift=day", "/off-trail"],
  ] as const) {
    await page.goto(path);
    for (const selector of [
      'link[rel="canonical"]',
      'meta[property="og:url"]',
    ]) {
      const raw =
        (await page.locator(selector).getAttribute("href")) ??
        (await page.locator(selector).getAttribute("content"));
      expect(raw).toBeTruthy();
      const url = new URL(raw ?? "");
      expect(url.pathname).toBe(expectedPath);
      expect(url.search).toBe("");
      expect(url.hash).toBe("");
    }
  }
});

// Favicon + iOS touch icon are emitted once from BaseLayout, so they appear on
// every route — asserting on "/" proves the shared shell wiring. GETting each
// href confirms the portrait-derived PNGs were actually emitted, not just that
// the tags were written.
test("favicon and apple-touch-icon are present and resolve", async ({
  page,
}) => {
  await page.goto("/");

  // Tab favicon: PNG link whose generated asset resolves.
  const favicon = page.locator('link[rel~="icon"]');
  await expect(favicon).toHaveCount(1);
  await expect(favicon).toHaveAttribute("type", "image/png");
  const faviconHref = await favicon.getAttribute("href");
  expect(faviconHref).toBeTruthy();
  const faviconResp = await page.request.get(faviconHref ?? "");
  expect(faviconResp.status()).toBe(200);
  expect(faviconResp.headers()["content-type"]).toContain("image/png");

  // iOS home-screen / bookmark icon.
  const touchIcon = page.locator('link[rel="apple-touch-icon"]');
  await expect(touchIcon).toHaveCount(1);
  const touchHref = await touchIcon.getAttribute("href");
  expect(touchHref).toBeTruthy();
  const touchResp = await page.request.get(touchHref ?? "");
  expect(touchResp.status()).toBe(200);
});

// Home embeds a JSON-LD @graph containing a schema.org Person node for
// Korab — the canonical identity anchor other pages' JSON-LD references via
// @id / mainEntity.
test("home JSON-LD graph includes a Person node", async ({ page }) => {
  await page.goto("/");
  const jsonLdText = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const jsonLd = JSON.parse(jsonLdText ?? "{}");
  expect(jsonLd["@graph"]).toBeTruthy();
  const personNode = (jsonLd["@graph"] as Array<Record<string, unknown>>).find(
    (node) => node["@type"] === "Person",
  );
  expect(personNode).toBeTruthy();
  expect(personNode?.name).toBe("Korab Eland");
  expect(personNode?.["@id"]).toBe("https://korabeland.com/#person");
  expect(personNode?.description).toBe(STATUS.personDescription);

  // Relocation readout: the address derives from src/lib/status.ts (the single
  // source for location facts), and nationality signals work-authorization
  // intent (R5).
  const address = personNode?.address as Record<string, unknown> | undefined;
  expect(address).toBeTruthy();
  expect(address?.addressLocality).toBe(STATUS.base);
  expect(address?.addressCountry).toBe(STATUS.baseCountryCode);
  // Dual citizenship: nationality is an array of Country nodes (US + AU).
  const nationality = personNode?.nationality as
    | Array<Record<string, unknown>>
    | undefined;
  expect(Array.isArray(nationality)).toBe(true);
  const names = (nationality ?? []).map((n) => n.name);
  expect(names).toContain("United States");
  expect(names).toContain("Australia");
});

// A note's article node is its own page, authored by the site's Person.
test("note JSON-LD names its own page and links the Person", async ({
  page,
}) => {
  await page.goto("/notes/hello-world");
  const jsonLdText = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const jsonLd = JSON.parse(jsonLdText ?? "{}");
  const self = "https://korabeland.com/notes/hello-world";
  expect(jsonLd["@type"]).toBe("BlogPosting");
  expect(jsonLd["@id"]).toBe(self);
  expect(jsonLd.mainEntityOfPage?.["@id"]).toBe(self);
  expect(jsonLd.author?.["@id"]).toBe("https://korabeland.com/#person");
  expect(jsonLd.author?.url).toBe("https://korabeland.com/about");
});

// /about references the Person node via mainEntity rather than duplicating it.
test("/about JSON-LD references the Person node via mainEntity", async ({
  page,
}) => {
  await page.goto("/about");
  const jsonLdText = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const jsonLd = JSON.parse(jsonLdText ?? "{}");
  expect(jsonLd["@type"]).toBe("ProfilePage");
  expect(jsonLd.mainEntity?.["@id"]).toBe("https://korabeland.com/#person");
});

// Tailored /for/ pages are unlisted: noindex (asserted per-route above) AND
// absent from the sitemap (AE5). Build-time output, so this is meaningful
// post-build / in CI; it skips under the dev server.
test("sitemap excludes /for/ tailored pages and /off-trail", async ({
  request,
}) => {
  const indexResp = await request.get("/sitemap-index.xml");
  if (indexResp.status() !== 200) {
    test.skip(true, "Sitemap not available in dev mode (build-time only)");
    return;
  }
  const sitemapResp = await request.get("/sitemap-0.xml");
  expect(sitemapResp.status()).toBe(200);
  const xml = await sitemapResp.text();
  expect(xml).not.toContain("/for/");
  expect(xml).not.toContain("/off-trail");
  // Guard against the filter over-matching: real pages stay listed.
  expect(xml).toContain("/about");
});

test("404 page sends noindex", async ({ page }) => {
  const resp = await page.goto("/404");
  expect(resp?.status()).toBeLessThan(500);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test("BaseLayout default description uses systems that scale", async ({
  page,
}) => {
  await page.goto("/dev/experience-preview");
  const expected =
    "Korab Eland, operator. I turn ambiguous problems into systems that scale.";
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    expected,
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    expected,
  );
  await expect(
    page.locator('meta[name="twitter:description"]'),
  ).toHaveAttribute("content", expected);
});
