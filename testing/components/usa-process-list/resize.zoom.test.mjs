import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-process-list/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { capturePageAtZoom } from "#support/pixels.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectStepsReadable } from "#components/usa-process-list/assertions.mjs";
import {
  expectCirclesClearOfText,
  lengthenTitles,
} from "#components/usa-process-list/fit.mjs";
import { expectNumbersPainted } from "#components/usa-process-list/paint.mjs";
import {
  expectActualZoom,
  openZoomedProcessList,
} from "#components/usa-process-list/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at each of `factors`, proves the
 * zoom took effect and runs `check` on the page. A failure names its zoom.
 */
async function atEachZoom(variant, factors, check) {
  for (const factor of factors) {
    const browser = await openZoomedProcessList(server.url, {
      variant,
      factor,
    });
    try {
      await expectActualZoom(browser, factor);
      await check(browser.page);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await browser.close();
    }
  }
}

/**
 * Steps fit and wrap, and every number stays painted in its circle clear of
 * the text, read from a capture of the zoomed tab.
 */
const expectStepsReadableAtZoom = (page) =>
  expectStepsReadable(page, capturePageAtZoom);

/** As expectStepsReadableAtZoom, with every step title lengthened first. */
async function expectLongStepsReadableAtZoom(page) {
  await lengthenTitles(page);
  await expectStepsReadableAtZoom(page);
}

describe("default variant", () => {
  /**
   * Scenario: 125%, 150%, 175% and 200% browser zoom.
   * Expected: steps are unclipped and do not overlap, and every number stays
   * painted in its circle clear of the text.
   */
  test("[PL-Z01] Steps and their numbers fit from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, expectStepsReadableAtZoom);
  });

  /**
   * Scenario: 400% browser zoom of a 1280px window, a 320px viewport, with
   * every step title lengthened.
   * Expected: steps wrap without clipping or overlap, numbers stay painted in
   * their circles clear of the text and nothing scrolls horizontally.
   */
  test("[PL-Z02] Long steps wrap with their numbers visible at 400% zoom", async () => {
    await atEachZoom("default", [4], expectLongStepsReadableAtZoom);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-Z01] Steps and their numbers fit from 125% to 200% zoom", async () => {
    await atEachZoom("custom-sizing", resizeFactors, expectStepsReadableAtZoom);
  });

  test("[PL-Z02] Long steps wrap with their numbers visible at 400% zoom", async () => {
    await atEachZoom("custom-sizing", [4], expectLongStepsReadableAtZoom);
  });
});

describe("no-text variant", () => {
  test("[PL-Z01] Step titles and their numbers fit from 125% to 200% zoom", async () => {
    await atEachZoom("no-text", resizeFactors, expectStepsReadableAtZoom);
  });

  test("[PL-Z02] Long step titles wrap with their numbers visible at 400% zoom", async () => {
    await atEachZoom("no-text", [4], expectLongStepsReadableAtZoom);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story at 400% zoom with one detail broken, as each control
 * describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the default numbers are transparent at 400% zoom.
   * Expected: the number painting check rejects circles without ink.
   */
  test("[PL-Z02] A circle without a visible number fails the number painting check", async () => {
    await atEachZoom("default", [4], async (page) => {
      await page.addStyleTag({
        content:
          ".usa-process-list__item::before { color: transparent !important; }",
      });
      await expect(
        expectNumbersPainted(page, capturePageAtZoom),
      ).rejects.toThrow("Step 1 number is not painted inside its circle");
    });
  });

  /**
   * Scenario: the default circles move 2.5rem right at 400% zoom, onto the
   * start of each title.
   * Expected: the circle check rejects a circle painted over text.
   */
  test("[PL-Z02] A number circle over its title fails the circle check", async () => {
    await atEachZoom("default", [4], async (page) => {
      await page.addStyleTag({
        content: ".usa-process-list__item::before { left: 2.5rem !important; }",
      });
      await expect(expectCirclesClearOfText(page)).rejects.toThrow(
        "Step 1 circle overlaps text",
      );
    });
  });
});
