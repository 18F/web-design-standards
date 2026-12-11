import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import {
  expectInsideViewport,
  expectLabelsOnScreen,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import { layouts, mobileViewport } from "#components/usa-header/header.mjs";
import { openMobileNavWithKeyboard } from "#components/usa-header/assertions.mjs";
import {
  expectDesktopLabelsFit,
  expectPanelLabelsFit,
  primaryItems,
} from "#components/usa-header/fit.mjs";

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page, then check the desktop header with each submenu
 * open and the panel with each submenu expanded.
 * Expected: no label is clipped, hidden or overlapping and the page does not
 * scroll horizontally.
 */
async function expectTextSpacingFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss("body") });
  await expectDesktopLabelsFit(page, variant);
  await page.setViewportSize(mobileViewport);
  await expectPanelLabelsFit(page, variant);
}

/**
 * Scenario: a 320px window: the site title and menu button, then the open
 * panel with each submenu expanded.
 * Expected: everything fits inside the viewport without clipping, overlap or
 * horizontal scrolling.
 */
async function expectReflowAt320(page, variant) {
  await expectLabelsOnScreen(page, {
    selector: ".usa-logo__text a, .usa-menu-btn",
    noun: "Header",
    count: 2,
  });
  await expectPanelLabelsFit(page, variant);
}

describe("default variant", () => {
  test("[HD-R01] Text spacing keeps every label readable", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectTextSpacingFits(page, "default");
  });

  test("[HD-R02] The header fits at 320px", async ({ page, openHeader }) => {
    await page.setViewportSize(narrowViewport);
    await openHeader("default");
    await expectReflowAt320(page, "default");
  });

  /**
   * Scenario: submenu links are clipped to 60px with hidden overflow, then
   * the text spacing check runs.
   * Expected: the check rejects the clipped link.
   */
  test(
    "[HD-R01] A clipped submenu link fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__submenu a { white-space: nowrap !important; overflow: hidden !important; width: 60px !important; display: block !important; }",
      });
      await expect(expectTextSpacingFits(page, "default")).rejects.toThrow(
        /clipped|extends outside/,
      );
    },
  );

  /**
   * Scenario: at 320px, primary links in the panel are clipped to 40px with
   * hidden overflow, then the reflow check runs.
   * Expected: the check rejects the clipped link.
   */
  test(
    "[HD-R02] A clipped panel link fails the reflow check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await page.setViewportSize(narrowViewport);
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary > li > a { white-space: nowrap !important; overflow: hidden !important; width: 40px !important; }",
      });
      await expect(expectReflowAt320(page, "default")).rejects.toThrow(
        /clipped|extends outside/,
      );
    },
  );

  /**
   * Scenario: at 320px, the last primary link in the open panel is shifted
   * 400px to the right, then the viewport check runs on the primary items.
   * Expected: the check rejects the link and reports where it ends.
   */
  test(
    "[HD-R02] A panel link past the viewport's right edge fails the viewport check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await page.setViewportSize(narrowViewport);
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary > li:last-child > a { position: relative; left: 400px; }",
      });
      await openMobileNavWithKeyboard(page);
      await expect(
        expectInsideViewport(page, {
          selector: primaryItems,
          count: layouts.default.primary.length,
        }),
      ).rejects.toThrow(
        /"<Simple link>" ends outside the viewport: it spans \d+ to \d+px of 320px/,
      );
    },
  );
});

describe("megamenu variant", () => {
  test("[HD-R01] Text spacing keeps every label readable", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectTextSpacingFits(page, "megamenu");
  });

  test("[HD-R02] The header fits at 320px", async ({ page, openHeader }) => {
    await page.setViewportSize(narrowViewport);
    await openHeader("megamenu");
    await expectReflowAt320(page, "megamenu");
  });
});

describe("extended variant", () => {
  test("[HD-R01] Text spacing keeps every label readable", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectTextSpacingFits(page, "extended");
  });

  test("[HD-R02] The header fits at 320px", async ({ page, openHeader }) => {
    await page.setViewportSize(narrowViewport);
    await openHeader("extended");
    await expectReflowAt320(page, "extended");
  });
});

describe("extended megamenu variant", () => {
  test("[HD-R01] Text spacing keeps every label readable", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectTextSpacingFits(page, "extended-megamenu");
  });

  test("[HD-R02] The header fits at 320px", async ({ page, openHeader }) => {
    await page.setViewportSize(narrowViewport);
    await openHeader("extended-megamenu");
    await expectReflowAt320(page, "extended-megamenu");
  });
});
