import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";
import { viewports } from "#components/usa-side-navigation/assertions.mjs";

const clicks = recordsOf("sidenavClicks");

/**
 * Scenario: at 1280px and at 320px, measure every link, nested links
 * included.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other link.
 */
async function expectLinksLargeEnough(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expectTargetSizeMinimum(page.locator(links), {
      minimumCount: layouts[variant].length,
    });
  }
}

/**
 * Scenario: press the mouse on each link, move to the page corner and
 * release; then press and release on the link.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectPressCancels(page, variant) {
  const all = page.locator(links);
  const activated = [];
  for (const [index, { label }] of layouts[variant].entries()) {
    const pending = async () =>
      expect(
        await clicks(page),
        `Pressing "${label}" must not activate it`,
      ).toEqual(activated);
    await pressAndRelease(page, all.nth(index), true, pending);
    expect(
      await clicks(page),
      `Releasing off "${label}" must not activate it`,
    ).toEqual(activated);
    await pressAndRelease(page, all.nth(index), false, pending);
    activated.push(index);
    expect(
      await clicks(page),
      `Releasing on "${label}" must activate it once`,
    ).toEqual(activated);
  }
}

/**
 * Scenario: compare each link's accessible name with its visible text.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, { fields: [], buttons: page.locator(links) });
}

describe("default variant", () => {
  test("[SN-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectLinksLargeEnough(page, "default");
  });

  test("[SN-P02] A link activates only when the mouse is released on it", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectPressCancels(page, "default");
  });

  test("[SN-P03] Accessible names contain the visible labels", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectNamesContainLabels(page);
  });
});

describe("one-level variant", () => {
  test("[SN-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectLinksLargeEnough(page, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectLinksLargeEnough(page, "two-levels");
  });

  test("[SN-P02] A link activates only when the mouse is released on it", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectPressCancels(page, "two-levels");
  });
});

describe("three-levels variant", () => {
  test("[SN-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectLinksLargeEnough(page, "three-levels");
  });

  test("[SN-P02] A link activates only when the mouse is released on it", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectPressCancels(page, "three-levels");
  });

  test("[SN-P03] Accessible names contain the visible labels", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectNamesContainLabels(page);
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
   * Scenario: shrink the grandchild links to 12px tall with no padding, then
   * run the target size check.
   * Expected: the check rejects them because each spacing circle meets a
   * neighbor.
   */
  test("[SN-P01] A 12px grandchild link pressed against its neighbors fails the target size check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page.addStyleTag({
      content:
        ".usa-sidenav__sublist .usa-sidenav__sublist a { height: 12px !important; padding-top: 0 !important; padding-bottom: 0 !important; font-size: 10px !important; line-height: 12px !important; overflow: hidden; }",
    });
    await expect(expectLinksLargeEnough(page, "three-levels")).rejects.toThrow(
      /x12\.0 CSS px .* circle meets/,
    );
  });

  /**
   * Scenario: make the child links activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates the first child
   * link.
   */
  test("[SN-P02] A link that activates on press fails the cancellation check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-sidenav__sublist a");
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page, "two-levels")).rejects.toThrow(
      'Pressing "Child link" must not activate it',
    );
  });

  /**
   * Scenario: name the current grandchild link "Overview" with aria-label,
   * then run the name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[SN-P03] A link named apart from its label fails the name check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page
      .locator(links)
      .nth(5)
      .evaluate((link) => link.setAttribute("aria-label", "Overview"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Overview" lacks "Grandchild link"',
    );
  });
});
