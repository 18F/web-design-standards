import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { links } from "#components/usa-link/links.mjs";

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
  test("[LK-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer visited example", () => {
  test("[LK-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await openLink("visited");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer long-labels example", () => {
  test("[LK-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: empty the text of the first link, then run the axe check.
   * Expected: axe reports the link without a name.
   */
  test("[LK-A01] A link without text fails the axe check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .first()
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });

  /**
   * Scenario: color the links on the dark background mid gray (#71767a),
   * under 2:1 against the background, then run the axe check.
   * Expected: axe reports the link text's color contrast.
   */
  test("[LK-A01] Pale link text on the dark background fails the axe check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        ".usa-dark-background a { color: rgb(113, 118, 122) !important; }",
    });
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /color-contrast/,
    );
  });
});
