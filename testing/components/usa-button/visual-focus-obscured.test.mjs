import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import { focusedText } from "#support/text.mjs";
import { focusableLabels } from "#components/usa-button/assertions.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the control
 * before the demo onto each focusable button.
 * Expected: each focused button scrolls fully into view below the header.
 */
async function expectEachFocusedButtonBelowStickyHeader(page) {
  const labels = await focusableLabels(page);
  expect(labels.length).toBeGreaterThan(0);
  await page.keyboard.press("Tab");
  await expectFocus(page, "before-button");
  for (const label of labels) {
    await page.keyboard.press("Tab");
    expect(await focusedText(page), "Focused button").toBe(label);
    await expectClearOfStickyHeader(page.locator(":focus"));
  }
}

describe("default variant", () => {
  test("[BT-V07] Each focused button stays visible below the sticky header", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openButton("default", { layout: "sticky" });
    await expectEachFocusedButtonBelowStickyHeader(page);
  });
});

describe("unstyled variant", () => {
  test("[BT-V07] Each focused button stays visible below the sticky header", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openButton("unstyled", { layout: "sticky" });
    await expectEachFocusedButtonBelowStickyHeader(page);
  });
});

describe("links variant", () => {
  test("[BT-V07] Each focused button stays visible below the sticky header", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openButton("links", { layout: "sticky" });
    await expectEachFocusedButtonBelowStickyHeader(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the sticky header grows to the full viewport height.
 * Expected: the sticky header check rejects the first focused button.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[BT-V07] A header that fills the viewport fails the sticky header check", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openButton("default", { layout: "sticky" });
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(
      expectEachFocusedButtonBelowStickyHeader(page),
    ).rejects.toThrow(/not covered by the sticky header/);
  });
});
