import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import { walkLinks } from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the
 * sentinel before the summary box onto each link.
 * Expected: each focused link scrolls fully into view below the header, and
 * a hit test 2px inside its top edge lands on the link itself, including the
 * link that wraps onto a second line.
 */
async function expectEachFocusedLinkBelowStickyHeader(page) {
  await walkLinks(page, () =>
    expectClearOfStickyHeader(page.locator(":focus"), { hit: "top" }),
  );
}

describe("consumer sticky header example", () => {
  test("[SB-V07] Each focused link stays visible below the sticky header", async ({
    page,
    openSummaryBox,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSummaryBox("default", { layout: "sticky" });
    await expectEachFocusedLinkBelowStickyHeader(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the sticky header grows to the full viewport height.
 * Expected: the sticky header check rejects the first focused link.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[SB-V07] A header that fills the viewport fails the sticky header check", async ({
    page,
    openSummaryBox,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSummaryBox("default", { layout: "sticky" });
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(expectEachFocusedLinkBelowStickyHeader(page)).rejects.toThrow(
      /find shelter must be visible and not covered by the sticky header/,
    );
  });
});
