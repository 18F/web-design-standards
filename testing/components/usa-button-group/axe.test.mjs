import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectNoAxeViolations(page);
  });
});

describe("segmented variant", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectNoAxeViolations(page);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectNoAxeViolations(page);
  });
});

describe("nested variant", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectNoAxeViolations(page);
  });
});

describe("disabled configuration", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled configuration", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("segmented-disabled configuration", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("segmented-aria-disabled configuration", () => {
  test("[BG-A01] Axe reports no violations", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-aria-disabled");
    await expectNoAxeViolations(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the axe check rejects
 * it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: axe reports the rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: empty the Map segment's label in the segmented story.
   * Expected: axe reports the button-name rule.
   */
  test("[BG-A01] A segment without a name fails the axe check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page
      .locator(".usa-button-group--segmented .usa-button")
      .first()
      .evaluate((button) => {
        button.textContent = "";
      });
    await expect(expectNoAxeViolations(page)).rejects.toThrow(
      /id: 'button-name'/,
    );
  });

  /**
   * Scenario: replace the default group's first list item with a bare div.
   * Expected: axe reports the list rule.
   */
  test("[BG-A01] A list child that is not a list item fails the axe check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .locator(".usa-button-group__item")
      .first()
      .evaluate((item) => {
        const div = document.createElement("div");
        div.append(...item.childNodes);
        item.replaceWith(div);
      });
    await expect(expectNoAxeViolations(page)).rejects.toThrow(/id: 'list'/);
  });
});
