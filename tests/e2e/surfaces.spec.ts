import { expect, test } from "@playwright/test";
import statsSeed from "../../src/content/trail-register/stats.seed.json" with {
  type: "json",
};

// Coverage for two recently-shipped surfaces: the colophon's featured "latest
// commit" (PR #13) and the hero social icon row (PR #14). Both are data- or
// content-driven and had no assertion beyond a page <h1>.

test("colophon features a latest commit with a valid datetime and earlier rows", async ({
  page,
}) => {
  await page.goto("/colophon?shift=day");
  await expect(page.locator("html")).toHaveAttribute("data-time", "day");

  const featured = page.locator(".commit-featured");
  await expect(featured).toHaveCount(1);

  // The featured commit must carry a machine-readable, parseable timestamp.
  // The visible date stays accurate after a build.
  const datetime = await featured
    .locator("time.commit-when")
    .getAttribute("datetime");
  expect(datetime).toBeTruthy();
  expect(Number.isNaN(Date.parse(datetime ?? ""))).toBe(false);
  await expect(featured.locator("time.commit-when")).toHaveText(
    /^\s*shipped \d{4}\.\d{2}\.\d{2}\s*$/,
  );

  await expect(featured.locator(".commit-featured-subject")).not.toBeEmpty();

  // The "earlier commits" list renders real rows, not an empty shell.
  expect(
    await page.locator("ol.commit-list li.commit").count(),
  ).toBeGreaterThan(0);
});

test("colophon renders the 'Built with AI, decided by me' section with live stats, sources, diagram, and no em dashes", async ({
  page,
}) => {
  await page.goto("/colophon");

  const section = page.locator("section.ai-split");
  await expect(section).toHaveCount(1);
  await expect(section.locator("h2#built-with-ai")).toHaveText(
    "Built with AI, decided by me",
  );

  await expect(section).toContainText(
    "A crew of AI coding agents builds it as a working product",
  );
  await expect(section).toContainText(
    "I set the direction, make the product and design calls, and approve every change before it goes live.",
  );
  await expect(section).toContainText(
    "I remain accountable for every decision on the page.",
  );

  const diagram = section.locator("figure.ai-crew-diagram");
  await expect(diagram.locator("figcaption")).toContainText(
    "separate queue for lab work",
  );
  // The artwork shows a different-family review on every pull request, which
  // the project's records do not support, so the caption and both alt texts
  // must correct it.
  await expect(diagram.locator("figcaption")).toContainText(
    "Not every change was reviewed by a different model family.",
  );
  for (const image of await diagram.locator("img").all()) {
    await expect(image).toHaveAttribute(
      "alt",
      /not every change got that different-family review/,
    );
  }
  await expect(diagram.locator("picture")).toHaveCount(2);
  await expect(diagram.locator("img")).toHaveCount(2);
  await expect(diagram.locator("img").first()).toHaveAttribute(
    "alt",
    /Korab sends a plain-English request/,
  );
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() =>
      page
        .locator(".ai-crew-diagram img:visible")
        .evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
    )
    .toBe(true);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await expect
    .poll(() =>
      diagram
        .locator("picture.ai-crew-diagram-day img")
        .evaluate((image: HTMLImageElement) => image.currentSrc),
    )
    .toContain("ai-crew-flow-day-mobile.gen.");
  await page.goto("/colophon?shift=night");
  await expect(page.locator("html")).toHaveAttribute("data-time", "night");
  await expect(diagram.locator("picture.ai-crew-diagram-dark")).toBeVisible();
  await expect
    .poll(() =>
      diagram
        .locator("picture.ai-crew-diagram-dark img")
        .evaluate((image: HTMLImageElement) => image.currentSrc),
    )
    .toContain("ai-crew-flow-dark-mobile.gen.");

  // Three live repository stat cards: changes shipped, changes sent back, models used.
  const shipped = section.locator('.ai-stat-card[data-stat="shipped"]');
  const returned = section.locator('.ai-stat-card[data-stat="returned"]');
  const models = section.locator('.ai-stat-card[data-stat="models"]');

  await expect(shipped.locator(".ai-stat-title")).toHaveText("changes shipped");
  await expect(shipped.locator(".ai-stat-value")).toContainText(
    /\d+ merged pull requests/,
  );
  await expect(shipped.locator(".ai-stat-meta")).toContainText(
    "Pull request counts from public GitHub pull requests",
  );
  await expect(shipped.locator(".ai-stat-meta")).toContainText(
    "commit counts from commit history",
  );
  await expect(shipped.locator(".ai-stat-meta")).toContainText(
    /Live as of|Snapshot as of/,
  );

  await expect(returned.locator(".ai-stat-title")).toHaveText(
    "changes sent back",
  );
  await expect(returned.locator(".ai-stat-value")).toContainText(
    /\d+ closed without merging/,
  );
  await expect(returned.locator(".ai-stat-meta")).toContainText(
    "Closed pull request counts from public GitHub pull requests",
  );
  await expect(returned.locator(".ai-stat-meta")).toContainText(
    "pipeline fix counts from commits",
  );
  await expect(returned.locator(".ai-stat-meta")).toContainText(
    /Live as of|Snapshot as of/,
  );

  // Live builds serve commit counts from the saved snapshot, so each count's
  // own line carries the snapshot date, not only the source note below it.
  const countedOn = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(statsSeed.commits.asOf));
  await expect(shipped.locator(".ai-meter-caption")).toContainText(
    `commits on main as of ${countedOn}`,
  );
  await expect(models.locator(".ai-meter-caption")).toContainText(
    `As of ${countedOn}:`,
  );

  await expect(models.locator(".ai-stat-title")).toHaveText("models used");
  await expect(models.locator(".ai-stat-value")).toContainText(
    /\d+ of \d+ commits name a model in git/,
  );
  await expect(models.locator(".ai-stat-meta")).toContainText(
    "Source: Counted from Co-authored-by commit trailers and review logs",
  );
  await expect(models.locator(".ai-stat-meta")).toContainText(
    /Live as of|Snapshot as of/,
  );

  // Copy rule: no em dashes anywhere in the section.
  const textContent = (await section.textContent()) ?? "";
  expect(textContent).not.toContain("\u2014");
});

test("hero social row links to X, LinkedIn, GitHub, and email with aria-labels", async ({
  page,
}) => {
  await page.goto("/");

  const links = page.locator(".hero-social-link");
  await expect(links).toHaveCount(4);

  const expected: Array<[string, RegExp]> = [
    ["https://x.com/korabeland", /X$/],
    ["https://www.linkedin.com/in/korabeland", /LinkedIn$/],
    ["https://github.com/korabeland", /GitHub$/],
    ["mailto:hello@korabeland.com", /Email/],
  ];
  for (const [href, label] of expected) {
    const link = page.locator(`.hero-social-link[href="${href}"]`);
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("aria-label", label);
  }
});
