import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { submitForm } from "#components/usa-alert/alerts.mjs";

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
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("emergency variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("error variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("info variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("no-header variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("no-icon variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("slim variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("success variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("warning variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("test variant", () => {
  test("[AL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer form example", () => {
  /**
   * Scenario: submit the form empty, run axe at both widths, then fill in the
   * field, submit again and run axe again.
   * Expected: no violations with the error alert shown or with the success
   * alert shown.
   */
  test("[AL-A01] Axe reports no violations with the error alert and with the success alert", async ({
    page,
    openAlert,
  }) => {
    await openAlert("form");
    await submitForm(page);
    await expectNoAxeViolationsInBothLayouts(page);
    await page.setViewportSize(desktopContext.viewport);
    await submitForm(page, "Ada Lovelace");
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
   * Scenario: empty the text of the error alert's link, then run the axe
   * check.
   * Expected: axe reports the link without a name.
   */
  test("[AL-A01] A link without text fails the axe check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page
      .locator(".usa-alert a")
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });
});
