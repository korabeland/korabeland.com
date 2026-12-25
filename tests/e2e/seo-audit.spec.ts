import { expect, test } from "@playwright/test";
import { projectRoutesSync } from "../lib/collection-routes";

const articles = [
  ...projectRoutesSync().map((project) => project.path),
  "/lab/agent-fleet-day",
  "/lab/escalation-break-even",
  "/lab/will-it-fit",
];

test("SEO audit: About identifies the person in its ProfilePage", async ({
  page,
}) => {
  await page.goto("/about");
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "{}",
  );
  expect(schema.mainEntity).toMatchObject({
    "@type": "Person",
    name: "Korab Eland",
    url: "https://korabeland.com/about",
  });
});

test("SEO audit: each work and lab article identifies its author and page", async ({
  page,
}) => {
  for (const path of articles) {
    await page.goto(path);
    const schema = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .textContent()) ?? "{}",
    );
    expect(schema.author, path).toMatchObject({
      "@type": "Person",
      name: "Korab Eland",
      url: "https://korabeland.com/about",
    });
    expect(schema.mainEntityOfPage?.["@id"], path).toBe(
      `https://korabeland.com${path}`,
    );
  }
});

test("SEO audit: home canonical keeps its slash and the 404 has none", async ({
  page,
}) => {
  await page.goto("/");
  expect(
    await page.locator('link[rel="canonical"]').getAttribute("href"),
  ).toMatch(/\/$/);
  await page.goto("/404");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});
