import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { focusedDescription } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  focusedLinkIndex,
  linksOf,
  walkLinks,
} from "#components/usa-identifier/identifier.mjs";

const focusedLink = (page) => page.locator(".usa-identifier a:focus");

// The sticky header example shows the default identifier.
const shown = "default";

/**
 * Tab scrolls each link up from the bottom of the viewport. Firefox leaves
 * a link's box 1.33px past the bottom edge instead of scrolling for it, and
 * Chromium's whole-pixel scroll leaves it 0.06px past, with the label
 * itself in view.
 */
const clearOfHeader = (page) =>
  expectClearOfStickyHeader(focusedLink(page), { slack: 1.5 });

/**
 * Scenario: on a 390 by 650px page with a sticky site header and a full
 * screen of content above the identifier, Tab from the control before the
 * identifier through every link, then Shift+Tab from the control after it
 * back through every link.
 * Expected: each focused logo and link scrolls into view below the pinned
 * header with nothing covering it.
 */
async function expectFocusedLinksClear(page) {
  await walkLinks(page, shown, () => clearOfHeader(page));
  const layout = linksOf(shown);
  await page.locator("#after-identifier").focus();
  for (let index = layout.length - 1; index >= 0; index -= 1) {
    await page.keyboard.press("Shift+Tab");
    expect(
      await focusedLinkIndex(page),
      `Shift+Tab must reach link ${index + 1}, "${layout[index].label}", not ${await focusedDescription(page)}`,
    ).toBe(index);
    try {
      await clearOfHeader(page);
    } catch (error) {
      error.message = `Shift+Tab to link ${index + 1}, "${layout[index].label}": ${error.message}`;
      throw error;
    }
  }
}

describe("consumer sticky header example", () => {
  test("[ID-V07] Focused logos and links stay visible below the sticky header", async ({
    page,
    openIdentifier,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openIdentifier("sticky-header");
    await expectFocusedLinksClear(page);
  });
});

/**
 * Negative controls break the sticky header example and prove the sticky
 * header check rejects covered focus.
 * Scenario: the sticky header example with its header grown to fill the
 * viewport.
 * Expected: the check rejects the first focused link under the header.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: grow the sticky header to the full viewport height, then run
   * the sticky header check.
   * Expected: the check rejects the logo link, the first link Tab reaches.
   */
  test("[ID-V07] A header that fills the viewport fails the sticky header check", async ({
    page,
    openIdentifier,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openIdentifier("sticky-header");
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(expectFocusedLinksClear(page)).rejects.toThrow(
      /Link 1, "<Parent agency> logo": .*must be visible and not covered by the sticky header/,
    );
  });
});
