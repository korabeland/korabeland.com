import { expect, test } from "@playwright/test";
import { labTools } from "../../src/lib/lab-tools";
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
// collection-backed pages (call-tiering, lead-scoring) kept here deliberately
// so their real, hand-verified copy stays pinned. Every other published
// project/post gets a generic case below instead.
const curatedRoutes: SeoRouteCase[] = [
  {
    path: "/",
    title: "korab eland · marketing, CX and operations",
    descriptionFragment: "13 years in marketing, CX and operations",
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
    title: "Call Tiering by lead intent · case study · korab eland",
    descriptionFragment:
      "ranked leads by intent from answers they had already given",
    ogType: "article",
    noindex: false,
    hasJsonLd: true,
  },
  {
    path: "/work/lead-scoring",
    title: "Predictive Lead Scoring · case study · korab eland",
    descriptionFragment:
      "Predictive lead scoring can help sales teams focus their calls",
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
    title: "colophon · korab eland",
    descriptionFragment: "How korabeland.com was built",
    ogType: "website",
    noindex: false,
  },
  {
    path: "/notes",
    title: "field notes · korab eland",
    descriptionFragment: "Field notes on building",
    ogType: "website",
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

// Generic cases for every project/post not curated above — the title and
// description convention mirrors src/pages/work/[slug].astro and
// src/pages/notes/[slug].astro exactly (` · case study · korab eland` and
// ` · notes · korab eland`), so a new case study or post is covered the moment it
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
        ? `${p.searchTitle} · lab · korab eland`
        : `${p.searchTitle} · case study · korab eland`,
      descriptionFragment: escapeRegExp(
        p.searchDescription || (isLab ? p.title : `Case study: ${p.title}`),
      ),
      ogType: "article",
      noindex: false,
    };
  });

const generatedPostRoutes: SeoRouteCase[] = posts.map((p) => ({
  path: p.path,
  title: `${p.searchTitle} · notes · korab eland`,
  descriptionFragment: escapeRegExp(
    p.searchDescription || `Field note: ${p.title}`,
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

// Search audit, December 2026: the sitemap lists the home page with its slash,
// and a missing page must not name itself as the address to index.
test("home canonical keeps its slash and the 404 has none", async ({
  page,
}) => {
  await page.goto("/");
  expect(
    await page.locator('link[rel="canonical"]').getAttribute("href"),
  ).toMatch(/[^/]\/$/);
  await page.goto("/404");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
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

  // Relocation readout: the address derives from src/lib/status.ts (the single
  // source for location facts).
  const address = personNode?.address as Record<string, unknown> | undefined;
  expect(address).toBeTruthy();
  expect(address?.addressLocality).toBe(STATUS.base);
  expect(address?.addressCountry).toBe(STATUS.baseCountryCode);
  expect(personNode?.nationality).toBeUndefined();
});

// A note's article node is its own page, authored by the site's Person.
test("note JSON-LD names its own page and links the Person", async ({
  page,
}) => {
  await page.goto("/notes/cognitive-debt");
  const jsonLdText = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const jsonLd = JSON.parse(jsonLdText ?? "{}");
  const self = "https://korabeland.com/notes/cognitive-debt";
  expect(jsonLd["@type"]).toBe("BlogPosting");
  expect(jsonLd["@id"]).toBe(self);
  expect(jsonLd.mainEntityOfPage?.["@id"]).toBe(self);
  expect(jsonLd.author?.["@id"]).toBe("https://korabeland.com/#person");
  expect(jsonLd.author?.url).toBe("https://korabeland.com/about");
});

// Search audit, December 2026: Google reads each article alone, so its author
// needs a type and a name on that page, not only an @id.
test("each work and lab article names its author and page", async ({
  request,
}) => {
  const paths = [
    ...projects.map((project) => project.path),
    ...labTools
      .map((tool) => tool.href)
      .filter((href) => href.startsWith("/lab/")),
  ];
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    const jsonLd = JSON.parse(
      html.match(
        /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s,
      )?.[1] ?? "{}",
    );
    expect(jsonLd.author, path).toMatchObject({
      "@type": "Person",
      name: "Korab Eland",
      url: "https://korabeland.com/about",
    });
    expect(jsonLd.mainEntityOfPage?.["@id"], path).toBe(
      `https://korabeland.com${path}`,
    );
  }
});

// /about names the Person and points at the full node on the home page by @id.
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
  // Google's ProfilePage check needs a typed, named entity on this page.
  expect(jsonLd.mainEntity?.["@type"]).toBe("Person");
  expect(jsonLd.mainEntity?.name).toBe("Korab Eland");
});

// Tailored /for/ pages are unlisted: noindex (asserted per-route above) AND
// absent from the sitemap (AE5). Notes are unlisted too; their noindex is a
// Vercel header, asserted in tests/security-headers.test.ts. Build-time output,
// so this is meaningful post-build / in CI; it skips under the dev server.
test("sitemap excludes /for/ tailored pages, notes and /off-trail", async ({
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
  expect(xml).not.toContain("/notes");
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
