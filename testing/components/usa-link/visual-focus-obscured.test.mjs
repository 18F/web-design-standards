import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { focusedDescription } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  focusedLinkIndex,
  layouts,
  links,
  walkLinks,
} from "#components/usa-link/links.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the
 * sentinel before the example through every link, then Shift+Tab back from
 * the sentinel after it.
 * Expected: each focused link is scrolled fully into view below the header
 * in both directions, so the header never hides the link that has focus.
 */
async function expectFocusedLinksBelowStickyHeader(page, variant) {
  const all = page.locator(links);
  const layout = layouts[variant];
  await walkLinks(page, variant, (index) =>
    expectClearOfStickyHeader(all.nth(index)),
  );
  await page.locator("#after-link").focus();
  for (let index = layout.length - 1; index >= 0; index -= 1) {
    await page.keyboard.press("Shift+Tab");
    expect(
      await focusedLinkIndex(page),
      `Shift+Tab ${layout.length - index} must reach link ${index + 1}, "${layout[index].label}", not ${await focusedDescription(page)}`,
    ).toBe(index);
    await expectClearOfStickyHeader(all.nth(index));
  }
}

describe("default variant", () => {
  test("[LK-V09] Each focused link stays visible below the sticky header", async ({
    page,
    openLink,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openLink("default", { layout: "sticky" });
    await expectFocusedLinksBelowStickyHeader(page, "default");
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
   * Scenario: the sticky header grows to the full viewport height, then run
   * the sticky header check.
   * Expected: the check rejects the first focused link, which the header
   * covers.
   */
  test("[LK-V09] A header that fills the viewport fails the sticky header check", async ({
    page,
    openLink,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openLink("default", { layout: "sticky" });
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(
      expectFocusedLinksBelowStickyHeader(page, "default"),
    ).rejects.toThrow(
      "a text link must be visible and not covered by the sticky header",
    );
  });
});
