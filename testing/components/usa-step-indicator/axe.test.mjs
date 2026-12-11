import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { inBothLayouts } from "#components/usa-step-indicator/steps.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, where labels and counters show, then again at 320px, where only
 * the segment bars and the heading show.
 * Expected: no violations in either layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await inBothLayouts(page, () => expectNoAxeViolations(page));
}

describe("default variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("center-counters variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("center-no-labels variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("center variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("counters-sm variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("counters variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("no-labels variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("short variant", () => {
  test("[SI-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer multi-step form example", () => {
  /**
   * Scenario: the default story above a Continue button and the page's own
   * status region; press Continue once.
   * Expected: no violations at 1280px and 320px before or after the
   * indicator moves to the fourth step.
   */
  test("[SI-A01] Axe reports no violations before and after Continue", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("multi-step-form");
    await expectNoAxeViolationsInBothLayouts(page);
    await page.setViewportSize(desktopContext.viewport);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect
      .poll(() => page.locator("#step-status").innerText())
      .toBe("Step 4 of 5: Signature");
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
   * Scenario: add a div holding text to the default story's segment list,
   * then run the axe check.
   * Expected: axe reports a list whose children are not all list items.
   */
  test("[SI-A01] A segment list with a non-item child fails the axe check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.locator(".usa-step-indicator__segments").evaluate((list) => {
      const stray = document.createElement("div");
      stray.textContent = "Stray step";
      list.append(stray);
    });
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /id: 'list'/,
    );
  });
});
