import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectNavigationFits,
  expectSectionsFit,
} from "#components/usa-in-page-navigation/fit.mjs";
import {
  aside,
  jumpWithEnter,
} from "#components/usa-in-page-navigation/navigation.mjs";

// The narrowest window that shows the navigation: USWDS shows it from the
// tablet breakpoint up.
const tabletViewport = { width: 640, height: 900 };

/**
 * Scenario: a 640px window, the narrowest that shows the navigation beside
 * the content; then Enter on the fourth link.
 * Expected: the title and links wrap inside the navigation without clipping,
 * overlap or horizontal scrolling, and Enter still moves focus to the
 * section.
 */
async function expectNavigationReflows(page, variant) {
  expect(
    await aside(page).isVisible(),
    "The navigation must be shown at 640px",
  ).toBe(true);
  await expectNavigationFits(page, variant);
  const { section } = await jumpWithEnter(page, 3);
  await expect
    .poll(() =>
      section.evaluate((heading) => heading === document.activeElement),
    )
    .toBe(true);
}

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page.
 * Expected: the title and every link stay painted, unclipped and clear of
 * each other, and the page does not scroll horizontally.
 */
async function expectTextSpacingFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss("body") });
  await expectNavigationFits(page, variant);
}

describe("default variant", () => {
  test("[IP-R01] Every section heading fits without horizontal scrolling at 320px", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openInPageNavigation();
    await expectSectionsFit(page, "default");
  });

  test("[IP-R02] Links wrap inside the navigation at 640px", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(tabletViewport);
    await openInPageNavigation();
    await expectNavigationReflows(page, "default");
  });

  test("[IP-R03] Text spacing keeps the title and links readable", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectTextSpacingFits(page, "default");
  });
});

describe("nested headers variant", () => {
  test("[IP-R01] Every section heading fits without horizontal scrolling at 320px", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openInPageNavigation("nested-headers");
    await expectSectionsFit(page, "nested-headers");
  });

  test("[IP-R02] Links wrap inside the navigation at 640px", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(tabletViewport);
    await openInPageNavigation("nested-headers");
    await expectNavigationReflows(page, "nested-headers");
  });

  test("[IP-R03] Text spacing keeps the title and links readable", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectTextSpacingFits(page, "nested-headers");
  });
});

/**
 * Negative controls break one layout detail each and prove the reflow,
 * viewport and text spacing checks reject it.
 * Scenario: the default page with content shifted past the viewport edge, a
 * link that cannot wrap, or a clipped link under text spacing.
 * Expected: the check reports the element that breaks.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px, shift the page content 2rem past the start edge.
   * Expected: the viewport check rejects headings that start outside the
   * viewport.
   */
  test("[IP-R01] A heading pushed past the viewport edge fails the viewport check", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openInPageNavigation();
    await page.addStyleTag({
      content: "main { margin-inline-start: -2rem !important; }",
    });
    await expect(expectSectionsFit(page, "default")).rejects.toThrow(
      /starts outside the viewport: it spans -\d+ to \d+px of 320px/,
    );
  });

  /**
   * Scenario: at 640px, keep each link on one line.
   * Expected: the reflow check rejects the long link's text outside its box.
   */
  test("[IP-R02] A link that does not wrap fails the reflow check", async ({
    page,
    openInPageNavigation,
  }) => {
    await page.setViewportSize(tabletViewport);
    await openInPageNavigation();
    await page.addStyleTag({
      content: ".usa-in-page-nav__link { white-space: nowrap !important; }",
    });
    await expect(expectNavigationReflows(page, "default")).rejects.toThrow(
      /Text extends outside label \d+/,
    );
  });

  /**
   * Scenario: cap each link at 1.5rem with its overflow hidden, then apply
   * text spacing.
   * Expected: the text spacing check rejects the clipped link text.
   */
  test("[IP-R03] A link clipped under text spacing fails the text spacing check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link { max-height: 1.5rem !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingFits(page, "default")).rejects.toThrow(
      /Text is clipped by A/,
    );
  });
});
