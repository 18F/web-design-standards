import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-tag/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { zoomedCapture } from "#support/pixels.mjs";
import {
  expectLongTagWraps,
  expectTagFits,
  expectWrappedTextUncovered,
} from "#components/usa-tag/fit.mjs";
import { expectActualZoom, openZoomedTag } from "#components/usa-tag/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh Chromium tab at each factor in turn, the long
 * tag when `long` is set, checks the zoom took effect, runs `check` on the
 * page and prefixes any failure with the factor.
 */
async function atEachZoom(variant, factors, check, { long = false } = {}) {
  const baseURL = long ? `${server.url}/?long=1` : server.url;
  for (const factor of factors) {
    const browser = await openZoomedTag(baseURL, { variant, factor });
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

/** The uncovered text check, read through tab zoom's device pixels. */
const expectZoomedTextUncovered = (page) =>
  expectWrappedTextUncovered(page, { screenshot: zoomedCapture });

describe("default variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at each factor from 125% to
   * 200%.
   * Expected: the tag text grows with the zoom, stays inside its background
   * and the viewport, and nothing scrolls horizontally.
   */
  test("[TG-Z01] The tag text fits from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, expectTagFits);
  });

  test("[TG-Z01] A long tag wraps and fits from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, expectLongTagWraps, {
      long: true,
    });
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at each factor from 125% to
   * 200%, with the long tag, whose commas, semicolon, parentheses, Q and Ç
   * reach below the baseline.
   * Expected: each line's background leaves the text of the line above
   * uncovered, so every character keeps its shape.
   */
  test(
    "[TG-Z01] Each line of a long tag leaves the text above it uncovered from 125% to 200% zoom",
    { tags: ["TG-WRAPPED-TEXT-GLYPH"] },
    async () => {
      await atEachZoom("default", resizeFactors, expectZoomedTextUncovered, {
        long: true,
      });
    },
  );

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400% of a 1280px window, a
   * 320px viewport, with the long tag.
   * Expected: the tag wraps onto several lines inside the viewport and
   * nothing scrolls horizontally.
   */
  test("[TG-Z02] A long tag wraps inside the viewport at 400% zoom", async () => {
    await atEachZoom("default", [4], expectLongTagWraps, { long: true });
  });

  /**
   * Scenario: at 400% zoom, the long tag gets `white-space: nowrap`.
   * Expected: the reflow check rejects tag text outside the viewport.
   */
  test(
    "[TG-Z02] A long tag that cannot wrap at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await expect(
        atEachZoom(
          "default",
          [4],
          async (page) => {
            await page.addStyleTag({
              content: ".usa-tag { white-space: nowrap !important; }",
            });
            await expectLongTagWraps(page);
          },
          { long: true },
        ),
      ).rejects.toThrow(/^400%: .* outside the viewport/s);
    },
  );
});

describe("big variant", () => {
  test("[TG-Z01] The tag text fits from 125% to 200% zoom", async () => {
    await atEachZoom("big", resizeFactors, expectTagFits);
  });

  test("[TG-Z01] A long tag wraps and fits from 125% to 200% zoom", async () => {
    await atEachZoom("big", resizeFactors, expectLongTagWraps, { long: true });
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at each factor from 125% to
   * 200%, with the long big tag, whose commas, semicolon, parentheses, Q and
   * Ç reach below the baseline.
   * Expected: each line's background leaves the text of the line above
   * uncovered, so every character keeps its shape.
   */
  test(
    "[TG-Z01] Each line of a long tag leaves the text above it uncovered from 125% to 200% zoom",
    { tags: ["TG-WRAPPED-TEXT-GLYPH"] },
    async () => {
      await atEachZoom("big", resizeFactors, expectZoomedTextUncovered, {
        long: true,
      });
    },
  );

  test("[TG-Z02] A long tag wraps inside the viewport at 400% zoom", async () => {
    await atEachZoom("big", [4], expectLongTagWraps, { long: true });
  });
});
