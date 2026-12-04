import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { buttonAt } from "#components/usa-accordion/assertions.mjs";

/**
 * Scenario: Tab from the sentinel to the second button and press Enter.
 * Expected: the second panel opens and axe reports no violations in that
 * state.
 */
async function expectNoAxeViolationsAfterKeyboardToggle(page) {
  await page.locator("#before-accordion").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(
    await buttonAt(page, 1).getAttribute("aria-expanded"),
    "Second button expanded state",
  ).toBe("true");
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[AC-A01] Axe reports no violations", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectNoAxeViolations(page);
  });

  test("[AC-A01] Axe reports no violations after the keyboard opens a panel", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectNoAxeViolationsAfterKeyboardToggle(page);
  });
});

describe("bordered variant", () => {
  test("[AC-A01] Axe reports no violations", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectNoAxeViolations(page);
  });
});

describe("multiselectable variant", () => {
  test("[AC-A01] Axe reports no violations after the keyboard opens a panel", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectNoAxeViolationsAfterKeyboardToggle(page);
  });
});

describe("icon-start variant", () => {
  test("[AC-A01] Axe reports no violations", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectNoAxeViolations(page);
  });
});

describe("icon-end variant", () => {
  test("[AC-A01] Axe reports no violations", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectNoAxeViolations(page);
  });
});
