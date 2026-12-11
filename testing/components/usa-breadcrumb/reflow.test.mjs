import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { openRightToLeft } from "#support/forms.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  expectInsideViewport,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import {
  expectCollapsedTrailFits,
  expectFullTrailFits,
  lengthenLabels,
  wrappingTruncateCss,
} from "#components/usa-breadcrumb/fit.mjs";
import {
  fullViewport,
  parentLink,
  tabThroughTrail,
  wrapViewport,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * USWDS hides horizontal overflow on body, so a user cannot scroll the page
 * horizontally; only moving focus can. The page heading and the parent link
 * are what the reader sees of the page around the trail.
 * Scenario: at 320px, where the trail collapses, Tab from the sentinel
 * before the breadcrumb until focus leaves it, then measure the parent link.
 * Expected: no Tab scrolls the page horizontally, the page heading and the
 * parent link stay inside the viewport at every stop, and the parent link's
 * text is painted and unclipped on a page no wider than the viewport.
 */
async function expectCollapsedTrailReflows(page) {
  await page.setViewportSize(narrowViewport);
  await tabThroughTrail(
    page,
    async (index) => {
      await nextFrames(page);
      expect(
        await page.evaluate(() => window.scrollX),
        `Focusing link ${index + 1} must not scroll the page horizontally`,
      ).toBe(0);
      await expectInsideViewport(page, {
        selector: `main h1, ${parentLink}`,
        count: 2,
      });
    },
    { unfocusedShots: false },
  );
  await expectCollapsedTrailFits(page);
}

/**
 * Scenario: at 320px, where the trail collapses, measure the parent link.
 * Expected: the parent link and its text stay inside the viewport, painted
 * and unclipped, and nothing scrolls horizontally.
 */
async function expectCollapsedTrailFitsNarrow(page) {
  await page.setViewportSize(narrowViewport);
  await expectCollapsedTrailFits(page);
}

/**
 * Scenario: lengthen every label and the current page to several lines,
 * then measure the whole trail at 480px and the parent link at 320px.
 * Expected: every crumb wraps inside its item and the viewport without
 * clipping or overlap, and nothing scrolls horizontally.
 */
async function expectLongLabelsReflow(page) {
  await lengthenLabels(page);
  await page.setViewportSize(wrapViewport);
  await expectFullTrailFits(page);
  await expectCollapsedTrailFitsNarrow(page);
}

/**
 * Scenario: at 1280px and at 480px, where the whole trail shows, measure
 * every crumb, the current page included.
 * Expected: each crumb's whole text is painted inside its item and the
 * viewport, unclipped and without overlap, and nothing scrolls
 * horizontally.
 */
async function expectWholeLabelsShown(page) {
  for (const viewport of [fullViewport, wrapViewport]) {
    await page.setViewportSize(viewport);
    await expectFullTrailFits(page);
  }
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then measure the whole trail at 1280px and at 480px and the parent
 * link at 320px.
 * Expected: crumb text stays inside its item and the viewport without
 * clipping or overlap at each width.
 */
async function expectTextSpacingKeepsCrumbsReadable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectWholeLabelsShown(page);
  await expectCollapsedTrailFitsNarrow(page);
}

/**
 * The repair the right-to-left defect needs: the collapsed crumbs move off
 * the inline start edge, the left on a left-to-right page and the right on a
 * right-to-left one, which no page can scroll to.
 */
const inlineStartHiddenCss =
  ".usa-breadcrumb__list-item { left: auto !important; inset-inline-start: -999em !important; }";

describe("default variant", () => {
  test("[BC-R01] The trail collapses to the parent link and Tab never scrolls the page horizontally at 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectCollapsedTrailReflows(page);
  });

  test("[BC-R02] Long labels wrap inside the viewport at 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectLongLabelsReflow(page);
  });

  test("[BC-R03] Text spacing keeps every crumb readable at 1280px, 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectTextSpacingKeepsCrumbsReadable(page);
  });
});

describe("truncate variant", () => {
  test("[BC-R01] The trail collapses to the parent link and Tab never scrolls the page horizontally at 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectCollapsedTrailReflows(page);
  });

  /**
   * The truncate list keeps the trail on one line on the 608px test page and
   * hides what does not fit, so it cuts off the current page and, at 480px,
   * the third link.
   * Scenario: apply the WCAG text spacing to the truncate trail, then measure
   * it at 1280px, 480px and 320px.
   * Expected: each crumb's whole text is painted inside its item and the
   * viewport, unclipped and without overlap, at each width.
   */
  test(
    "[BC-R03] Text spacing keeps every crumb readable at 1280px, 480px and 320px",
    { tags: ["BC-TRUNCATE-CURRENT-PAGE-CUT"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("truncate");
      await expectTextSpacingKeepsCrumbsReadable(page);
    },
  );
});

describe("metadata integration", () => {
  test("[BC-R01] The trail collapses to the parent link and Tab never scrolls the page horizontally at 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectCollapsedTrailReflows(page);
  });

  test("[BC-R02] Long labels wrap inside the viewport at 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectLongLabelsReflow(page);
  });

  test("[BC-R03] Text spacing keeps every crumb readable at 1280px, 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectTextSpacingKeepsCrumbsReadable(page);
  });
});

/**
 * A consumer page set right to left with dir="rtl" on the root element, the
 * shipped markup and styles unchanged.
 */
describe("right-to-left default variant", () => {
  /**
   * The collapsed crumbs sit 999em off the left edge, past the start of a
   * right-to-left page's scroll range. A user cannot scroll there, because
   * USWDS hides horizontal overflow on body, but focus on a hidden crumb
   * scrolls the page to it.
   * Scenario: at 320px on a right-to-left page, Tab from the sentinel before
   * the breadcrumb until focus leaves it, then measure the parent link.
   * Expected: no Tab scrolls the page horizontally, the page heading and the
   * parent link stay inside the viewport at every stop, and the parent
   * link's text is painted and unclipped.
   */
  test(
    "[BC-R01-rtl] The trail collapses to the parent link and Tab never scrolls the page horizontally at 320px",
    { tags: ["BC-RTL-OFFSCREEN-LINK"] },
    async ({ page, openBreadcrumb }) => {
      await openRightToLeft(page, openBreadcrumb, "default", {
        viewport: narrowViewport,
      });
      await expectCollapsedTrailReflows(page);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: on a left-to-right page, hide the collapsed crumbs 999em off
   * the right edge instead of the left, then run the collapse check.
   * Expected: the check rejects the page, which Tab to a hidden crumb now
   * scrolls horizontally.
   */
  test("[BC-R01] A hidden crumb placed off the right edge fails the collapse check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item { left: auto !important; right: -999em !important; }",
    });
    await expect(expectCollapsedTrailReflows(page)).rejects.toThrow(
      "must not scroll the page horizontally",
    );
  });

  /**
   * Scenario: keep every crumb on one line, then run the reflow check with
   * long labels.
   * Expected: the check rejects crumb text outside the viewport.
   */
  test("[BC-R02] A crumb that cannot wrap fails the reflow check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content: ".usa-breadcrumb__list-item { white-space: nowrap !important; }",
    });
    await expect(expectLongLabelsReflow(page)).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: cut the current page off at 200px with hidden overflow and an
   * ellipsis, then run the text spacing check.
   * Expected: the check rejects the text the current page item clips.
   */
  test("[BC-R03] A current page cut off with an ellipsis fails the text spacing check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:last-child { max-width: 200px !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis; }",
    });
    await expect(expectTextSpacingKeepsCrumbsReadable(page)).rejects.toThrow(
      "Text is clipped by LI",
    );
  });

  /**
   * Scenario: fix every crumb at one 24px line with hidden overflow, then run
   * the text spacing check.
   * Expected: the check rejects the wrapped current page, which its item
   * clips.
   */
  test("[BC-R03] A crumb of fixed height fails the text spacing check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item { height: 24px !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingKeepsCrumbsReadable(page)).rejects.toThrow(
      "Text is clipped by LI",
    );
  });
});

/**
 * Positive controls repair one layout detail the way USWDS could and prove
 * the check then accepts it, so a failing check measures the defect.
 * Scenario: an example with one detail repaired, as each control describes.
 * Expected: the named check accepts the repaired example.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: on a right-to-left page at 320px, hide the collapsed crumbs off
   * the inline start edge, then run the collapse check.
   * Expected: the check accepts the page, which Tab no longer scrolls
   * horizontally.
   */
  test("[BC-R01-rtl] A hidden crumb placed off the inline start edge passes the collapse check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openRightToLeft(page, openBreadcrumb, "default", {
      viewport: narrowViewport,
    });
    await page.addStyleTag({ content: inlineStartHiddenCss });
    await expectCollapsedTrailReflows(page);
  });

  /**
   * Scenario: let the truncate list wrap between crumbs, then run the text
   * spacing check.
   * Expected: the check accepts the trail, which wraps the wider text and
   * shows the whole current page name.
   */
  test("[BC-R03] A truncate list that wraps passes the text spacing check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await page.addStyleTag({ content: wrappingTruncateCss });
    await expectTextSpacingKeepsCrumbsReadable(page);
  });
});
