import { describe } from "vitest";
import { narrowViewport } from "#support/layout.mjs";
import { test } from "#components/usa-side-navigation/browser.mjs";
import { expectLinksFit } from "#components/usa-side-navigation/fit.mjs";

describe("grid-container integration", () => {
  /**
   * Scenario: open the three-levels story in a grid container at 320px,
   * where _usa-sidenav.scss pulls the side navigation out by -1rem on each
   * side, over the container's padding.
   * Expected: the negative margins stop at the viewport's edges: every link
   * and its text stays inside the viewport, unclipped, and nothing scrolls
   * horizontally.
   */
  test("[SN-R01-grid-container] A side navigation in a grid container stays inside the viewport at 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSideNavigation("grid-container");
    await expectLinksFit(page, 9);
  });
});
