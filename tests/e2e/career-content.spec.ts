import { expect, test } from "@playwright/test";

test("About states each highlighted result once, readable on narrow screens", async ({
  page,
}) => {
  for (const width of [320, 375, 768]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/about", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const highlights = page.locator(".experience-metric");
    await expect(highlights).toHaveCount(4);
    for (const highlight of await highlights.all()) {
      // Intent: "state the four repeated results once, bold inside their
      // sentence".
      const result = await highlight.innerText();
      const bullet = highlight.locator("xpath=ancestor::li[1]");
      expect((await bullet.innerText()).split(result)).toHaveLength(2);
      const bounds = await highlight.boundingBox();
      expect(bounds).not.toBeNull();
      expect(
        (bounds?.x ?? 0) + (bounds?.width ?? 0),
        `Highlight overflows the ${width}px viewport: ${result}`,
      ).toBeLessThanOrEqual(width);
    }
  }
});

// Intent: the approved phone audit asks for a row of links under the About
// heading, so "job history is one tap away". A renamed heading id breaks one
// silently.
test("About's phone links bring their sections into view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 699 });
  for (const [link, target] of [
    ["Hiring details", page.getByRole("heading", { name: "Hiring details" })],
    ["Experience", page.getByRole("heading", { name: "Experience" })],
    ["Skills", page.getByRole("heading", { name: /^Skills/ })],
    ["Contact", page.locator(".about-close .contact-links")],
  ] as const) {
    await page.goto("/about");
    await expect(target).not.toBeInViewport();
    await page
      .getByRole("navigation", { name: "About" })
      .getByRole("link", { name: link })
      .click();
    await expect(target).toBeInViewport();
  }
});

test("About publishes the approved career history and linked endorsements", async ({
  page,
}) => {
  await page.goto("/about");
  const section = page.locator(".experience-section");
  await expect(section.locator(".experience-role")).toHaveText([
    "Customer Experience Manager",
    "Marketing and CX Manager",
    "Marketing Manager",
    "Digital Media Specialist",
    "Digital Media Buyer",
  ]);
  await expect(section.locator(".experience-period")).toHaveText([
    "2021–2026",
    "2019–2021",
    "2017–2019",
    "2015–2017",
    "2013–2015",
  ]);
  await expect(section).toContainText("2021–2026");
  await expect(section).toContainText("Plattform Education");
  await expect(section).toContainText("Lenexa, Kansas");
  for (const name of ["John Bright", "Britni Mapel", "Fern Speechley"]) {
    await expect(
      section.getByRole("link", { name: new RegExp(name) }),
    ).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/korabeland/details/recommendations/",
    );
  }
  await expect(section).not.toContainText("—");
  await expect(page.locator(".about-authorization")).toContainText(
    "Washington, DC",
  );
  await expect(
    page.locator(".about-operate + .experience-section + .skills-section"),
  ).toHaveCount(1);
});

test("About separates education from certificates and displays the current base", async ({
  page,
}) => {
  await page.goto("/about");
  const section = page.locator(".skills-section");
  await expect(section.locator(".skills-cat")).toHaveCount(5);
  const education = section.getByRole("list", {
    name: "Education",
    exact: true,
  });
  await expect(education.getByRole("listitem")).toHaveCount(4);
  await expect(education).toContainText(
    "Bachelor of Science in Journalism, Strategic Communications",
  );
  await expect(education).toContainText("James Cook University");
  const certificates = section.getByRole("list", {
    name: "Certifications",
    exact: true,
  });
  await expect(certificates.getByRole("listitem")).toHaveCount(6);
  await expect(certificates.getByRole("link")).toHaveCount(6);
  await expect(certificates).not.toContainText("Bachelor");
  await expect(page.locator(".about-authorization")).toHaveText(
    "Washington, DC · US and Australian citizen",
  );
  await expect(page.locator(".about-body")).toContainText(
    "I spent over a decade moving through that arc, first at Plattform Education, which became Keypath Education, and then at Keypath: media buyer, digital media specialist, marketing manager, marketing and CX manager, and finally CX manager for the Australian portfolio.",
  );
});
