import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { links } from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, then again at 320px.
 * Expected: no violations in either layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await expectNoAxeViolations(page);
  await page.setViewportSize(narrowViewport);
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[SB-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("linked configuration", () => {
  test("[SB-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("linked");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: empty the text of the "hypothermia" link, then run the axe
   * check.
   * Expected: axe reports the link without a name.
   */
  test("[SB-A01] A link without text fails the axe check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });

  /**
   * Scenario: color the item text light gray on the light blue box, then run
   * the axe check.
   * Expected: axe reports the text contrast.
   */
  test("[SB-A01] Pale item text fails the axe check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box li { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /color-contrast/,
    );
  });
});
