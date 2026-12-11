import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import { settleScroll } from "#support/isolation.mjs";
import {
  linkLabels,
  navLinks,
  sectionFor,
} from "#components/usa-in-page-navigation/navigation.mjs";

const scrollPosition = (page) => page.evaluate(() => window.scrollY);

/**
 * Scenario: press the mouse on the fourth link, move to the page corner and
 * release; then click the link.
 * Expected: neither the press nor the release away from the link scrolls
 * the page or changes the URL; a full click jumps to the link's section.
 */
async function expectPressAwayCancels(page) {
  const link = navLinks(page).nth(3);
  const url = page.url();
  const unchanged = async (when) => {
    expect(await scrollPosition(page), `Scroll position ${when}`).toBe(0);
    expect(page.url(), `URL ${when}`).toBe(url);
  };
  await pressAndRelease(page, link, true, () => unchanged("while pressed"));
  await settleScroll(page);
  await unchanged("after release away");
  await link.click();
  await settleScroll(page);
  expect(new URL(page.url()).hash).toBe(await link.getAttribute("href"));
  await expectInViewAndUncovered(await sectionFor(link));
}

/**
 * Scenario: measure every link in the navigation.
 * Expected: the pointer reaches each link at its center, and each holds an
 * uncovered 24px square or its 24px spacing circle meets no other link.
 */
async function expectLinksLargeEnough(page, variant) {
  await expectTargetSizeMinimum(navLinks(page), {
    minimumCount: linkLabels[variant].length,
  });
}

/**
 * Scenario: read each link's visible text and accessible name.
 * Expected: each name contains the text the link shows.
 */
async function expectVisibleTextInNames(page, variant) {
  expect(await navLinks(page).count(), "Navigation links").toBe(
    linkLabels[variant].length,
  );
  await expectLabelsInNames(page, { fields: [], buttons: navLinks(page) });
}

describe("default variant", () => {
  test("[IP-P01] Moving off a link before release cancels the jump", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectPressAwayCancels(page);
  });

  test("[IP-P02] Each link is at least 24px or spaced apart", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectLinksLargeEnough(page, "default");
  });

  /**
   * Scenario: shrink every link to 12px square with no padding, and remove
   * the list items' spacing, then run the target size check.
   * Expected: the check rejects the links because each spacing circle meets
   * a neighbor.
   */
  test(
    "[IP-P02] A 12px link pressed against its neighbors fails the target size check",
    { tags: ["control"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation();
      await page.addStyleTag({
        content:
          ".usa-in-page-nav__item { margin: 0 !important; padding: 0 !important; border: 0 !important; } .usa-in-page-nav__link { display: block; width: 12px !important; height: 12px !important; padding: 0 !important; overflow: hidden; }",
      });
      await expect(expectLinksLargeEnough(page, "default")).rejects.toThrow(
        /12\.0x12\.0 CSS px .* circle meets/,
      );
    },
  );

  test("[IP-P03] Each link's accessible name contains its visible text", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectVisibleTextInNames(page, "default");
  });

  /**
   * Scenario: give the first link an aria-label that leaves out its visible
   * text, then run the label-in-name check.
   * Expected: the check reports the name that lacks "Lorem ipsum dolor".
   */
  test(
    "[IP-P03] A link named without its visible text fails the label-in-name check",
    { tags: ["control"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation();
      await navLinks(page)
        .first()
        .evaluate((link) => link.setAttribute("aria-label", "First section"));
      await expect(expectVisibleTextInNames(page, "default")).rejects.toThrow(
        /"First section" lacks "Lorem ipsum dolor"/,
      );
    },
  );
});

describe("custom header selector variant", () => {
  test("[IP-P02] Each link is at least 24px or spaced apart", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectLinksLargeEnough(page, "custom-header-selector");
  });

  test("[IP-P03] Each link's accessible name contains its visible text", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectVisibleTextInNames(page, "custom-header-selector");
  });
});

describe("nested headers variant", () => {
  test("[IP-P01] Moving off a link before release cancels the jump", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectPressAwayCancels(page);
  });

  test("[IP-P02] Each link is at least 24px or spaced apart", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectLinksLargeEnough(page, "nested-headers");
  });

  test("[IP-P03] Each link's accessible name contains its visible text", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectVisibleTextInNames(page, "nested-headers");
  });
});
