import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [375, 1280]) {
  for (const shift of ["day", "night"]) {
    test(`job budget changes its verdict at ${width}px in ${shift}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`/dev/lab-template-preview?shift=${shift}`);
      await expect(page.locator("html")).toHaveAttribute("data-time", shift);
      const figure = page.locator("[data-budget-demo]");
      await expect(figure.getByText("Within the $5 budget")).toBeVisible();
      await figure.getByLabel("Job cost (dollars)").fill("6");
      await expect(figure.getByText("Over the $5 budget")).toBeVisible();
      await expect(figure.getByText("$6", { exact: true })).toBeVisible();
      expect(await figure.innerText()).not.toContain("—");
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
}

test("the initial example renders without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/dev/lab-template-preview");
  await expect(page.getByText("Within the $5 budget")).toBeVisible();
  await expect(page.getByLabel("Job cost (dollars)")).toBeDisabled();
  await expect(
    page.getByText("The example above shows the starting cost.", {
      exact: false,
    }),
  ).toBeVisible();
  await context.close();
});

test("the lab lists the calculator and the preview renders a tool entry", async ({
  page,
}) => {
  await page.goto("/lab");
  await expect(
    page.getByRole("link", { name: "Escalation break-even calculator" }),
  ).toHaveAttribute("href", "/lab/escalation-break-even");
  await page.goto("/dev/lab-template-preview");
  const tools = page.getByRole("region", { name: "Tools" });
  await expect(
    tools.getByRole("link", { name: "Job budget example" }),
  ).toHaveAttribute("href", "/dev/lab-template-preview");
  await expect(
    tools.getByText("Compare a job cost with a sample budget."),
  ).toBeVisible();
});
