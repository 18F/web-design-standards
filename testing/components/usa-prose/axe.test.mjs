import { describe } from "vitest";
import { test } from "#components/usa-prose/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";

describe("default variant", () => {
  test("[PR-A01] Axe reports no violations", async ({ page, openProse }) => {
    await openProse();
    await expectNoAxeViolations(page);
  });

  test("[PR-A01] Axe reports no violations at 320px", async ({
    page,
    openProse,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProse();
    await expectNoAxeViolations(page);
  });
});
