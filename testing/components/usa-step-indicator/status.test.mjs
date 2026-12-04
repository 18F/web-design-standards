import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import { expectFocus, tabTo } from "#support/focus.mjs";
import { segments } from "#components/usa-step-indicator/steps.mjs";

/**
 * On the multi-step form example, asserts that the page's status region is
 * an empty, shown role="status" region, then tabs to Continue, presses Enter
 * and asserts that the region names the new step while focus stays on
 * Continue, and that the indicator now marks Signature current, reads
 * Supporting documents as completed and names Signature in its heading.
 */
async function expectContinueAnnouncesNextStep(page) {
  const region = page.locator("#step-status");
  expect(await region.getAttribute("role"), "Status region role").toBe(
    "status",
  );
  expect(
    await region.getAttribute("aria-atomic"),
    "Status region aria-atomic",
  ).toBe("true");
  expect(await region.innerText(), "Status region text before Continue").toBe(
    "",
  );
  expect(
    await region.evaluate((element) => {
      const style = getComputedStyle(element);
      return style.display !== "none" && style.visibility === "visible";
    }),
    "The status region must be shown",
  ).toBe(true);
  await tabTo(page, "#step-continue");
  await page.keyboard.press("Enter");
  await expect.poll(() => region.innerText()).toBe("Step 4 of 5: Signature");
  await expectFocus(page, "step-continue");
  expect(
    await page.locator(".usa-step-indicator").ariaSnapshot(),
    "Indicator after Continue",
  ).toBe(
    [
      "- list:",
      "  - listitem: Personal information completed",
      "  - listitem: Household status completed",
      "  - listitem: Supporting documents completed",
      "  - listitem: Signature",
      "  - listitem: Review and submit not completed",
      '- heading "Step 4 of 5 Signature" [level=4]',
    ].join("\n"),
  );
  expect(
    await page
      .locator(segments)
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-current")),
      ),
    "The aria-current value of each segment after Continue",
  ).toEqual([null, null, null, "true", null]);
}

describe("consumer multi-step form example", () => {
  test("[SI-L01] Continue names the new step in the status region without moving focus", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("multi-step-form");
    await expectContinueAnnouncesNextStep(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the multi-step form example with one detail broken, as each
 * control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove role="status" from the form's status region, so its new
   * text is no longer announced without focus.
   * Expected: the status check reports the region's missing role.
   */
  test("[SI-L01] A region without the status role fails the step status check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("multi-step-form");
    await page.locator("#step-status").evaluate((region) => {
      region.removeAttribute("role");
    });
    await expect(expectContinueAnnouncesNextStep(page)).rejects.toThrow(
      /Status region role/,
    );
  });
});
