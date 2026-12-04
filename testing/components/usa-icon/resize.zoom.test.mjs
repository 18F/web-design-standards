import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-icon/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { capturePageAtZoom } from "#support/pixels.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectIconsFit,
  expectStoryTextFits,
} from "#components/usa-icon/fit.mjs";
import {
  exampleIcons,
  expectIconsPainted,
} from "#components/usa-icon/paint.mjs";
import {
  expectActualZoom,
  openZoomedIcon,
} from "#components/usa-icon/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens a variant or integration in a fresh browser profile at `factor`
 * browser zoom and closes it after `run`.
 */
async function withZoomedIcon(variant, factor, run) {
  const zoomed = await openZoomedIcon(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await run(zoomed.page);
  } finally {
    await zoomed.close();
  }
}

/** Every icon, measured from captures of the whole zoomed page in bands. */
const paintEveryIcon = (page, count) =>
  expectIconsPainted(page, { count, capture: capturePageAtZoom });

/**
 * Every icon, `count` of them, stays sized to its text or its size class and
 * lies unclipped inside the viewport and its containers at `factor` browser
 * zoom, and paints its symbol with at least 3:1 contrast. With `text`, the
 * story's text also stays painted, unclipped and inside the viewport.
 */
function expectIconsWholeAtZoom(variant, factor, count, { text = false } = {}) {
  return withZoomedIcon(variant, factor, async (page) => {
    if (text) await expectStoryTextFits(page, variant);
    await expectIconsFit(page, count);
    await paintEveryIcon(page, count);
  });
}

/**
 * Scenario: fresh-profile Chromium tab zoom at each factor from 125% to 200%
 * in turn.
 * Expected: every icon, `count` of them, stays sized to its text or its size
 * class, lies unclipped inside the viewport and its containers and paints
 * its symbol with at least 3:1 contrast, and with `text` the story's text
 * stays painted, unclipped and inside the viewport.
 */
async function expectIconsWholeAtEachZoom(variant, count, options) {
  for (const factor of resizeFactors) {
    try {
      await expectIconsWholeAtZoom(variant, factor, count, options);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    }
  }
}

describe("default variant", () => {
  test("[IC-Z01] Icons keep their size, unclipped and painted, from 125% to 200% zoom", async () => {
    await expectIconsWholeAtEachZoom("default", 243);
  });

  /**
   * Scenario: 400% browser zoom of a 1280px window, a 320px viewport, where
   * the gallery tiles stack in one column.
   * Expected: every icon stays sized to its text, lies unclipped inside the
   * viewport and paints its symbol at 3:1, measured in bands of the 39,000px
   * page.
   */
  test("[IC-Z02] Icons keep their size, unclipped and painted, at 400% zoom", async () => {
    await expectIconsWholeAtZoom("default", 4, 243);
  });
});

describe("sizes variant", () => {
  test("[IC-Z01] Text fits and icons keep their size, unclipped and painted, from 125% to 200% zoom", async () => {
    await expectIconsWholeAtEachZoom("sizes", 9, { text: true });
  });

  test("[IC-Z02] Icons keep their size, unclipped and painted, at 400% zoom", async () => {
    await expectIconsWholeAtZoom("sizes", 4, 9);
  });

  /**
   * Scenario: the sizes story at 400% browser zoom of a 1280px window, a
   * 320px viewport.
   * Expected: both paragraphs, the caption and every header and code cell are
   * painted, unclipped, not overlapping and inside the viewport, and the page
   * does not scroll horizontally.
   */
  test(
    "[IC-Z02] Text fits at 400% zoom",
    { tags: ["IC-SIZES-TABLE-CLIPPED"] },
    async () => {
      await withZoomedIcon("sizes", 4, (page) =>
        expectStoryTextFits(page, "sizes"),
      );
    },
  );
});

describe("consumer standalone example", () => {
  test("[IC-Z01] Icons keep their size, unclipped and painted, from 125% to 200% zoom", async () => {
    await expectIconsWholeAtEachZoom("standalone", 4);
  });

  test("[IC-Z02] Icons keep their size, unclipped and painted, at 400% zoom", async () => {
    await expectIconsWholeAtZoom("standalone", 4, 4);
  });
});

describe("consumer controls example", () => {
  test("[IC-Z01] Icons keep their size, unclipped and painted, from 125% to 200% zoom", async () => {
    await expectIconsWholeAtEachZoom("controls", 2);
  });

  test("[IC-Z02] Icons keep their size, unclipped and painted, at 400% zoom", async () => {
    await expectIconsWholeAtZoom("controls", 4, 2);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: an icon or story text changed at 125%, 200% or 400% zoom.
 * Expected: the icon fit, icon contrast or text fit check names the icon or
 * text and what is wrong with it.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the first icon, 1em of 2.66rem text, is pinned to half its
   * width at 200% zoom.
   * Expected: the icon fit check reports it narrower than its text's 1em.
   */
  test("[IC-Z01] A squeezed icon at 200% zoom fails the icon fit check", async () => {
    await withZoomedIcon("sizes", 2, async (page) => {
      await page.addStyleTag({
        content:
          "#icon-example p:first-child .usa-icon { width: 0.5em !important; }",
      });
      await expect(expectIconsFit(page, 9)).rejects.toThrow(
        /Icon 1 is 21\.3 by 42\.6px, not 42\.6px/,
      );
    });
  });

  /**
   * Scenario: the first paragraph is pinned to 1rem high with its overflow
   * hidden at 200% zoom, so it cuts off the lower part of its icon.
   * Expected: the icon fit check reports the icon cut off by the paragraph.
   */
  test("[IC-Z01] An icon cut off by its paragraph at 200% zoom fails the icon fit check", async () => {
    await withZoomedIcon("sizes", 2, async (page) => {
      await page.addStyleTag({
        content:
          "#icon-example p:first-child { height: 1rem !important; overflow: hidden !important; }",
      });
      await expect(expectIconsFit(page, 9)).rejects.toThrow(
        /Icon 1 is cut off by P/,
      );
    });
  });

  /**
   * Scenario: the first icon is shifted 320px right at 400% zoom, past the
   * right edge of the 320px viewport.
   * Expected: the icon fit check reports the icon outside the viewport.
   */
  test("[IC-Z02] An icon past the right edge at 400% zoom fails the icon fit check", async () => {
    await withZoomedIcon("sizes", 4, async (page) => {
      await page.addStyleTag({
        content:
          "#icon-example p:first-child .usa-icon { position: relative; left: 320px; }",
      });
      await expect(expectIconsFit(page, 9)).rejects.toThrow(
        /Icon 1 runs outside the viewport/,
      );
    });
  });

  /**
   * Scenario: the first sizes icon is filled base-light (#a9aeb1) on white
   * at 200% zoom.
   * Expected: the icon contrast check measures about 2.2:1, below 3:1.
   */
  test("[IC-Z01] A pale icon at 200% zoom fails the icon contrast check", async () => {
    await withZoomedIcon("sizes", 2, async (page) => {
      await exampleIcons(page)
        .first()
        .evaluate((icon) => icon.style.setProperty("fill", "#a9aeb1"));
      await expect(paintEveryIcon(page, 9)).rejects.toThrow(
        /Icon 1 \(arrow_forward\) rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    });
  });

  /**
   * Scenario: the last gallery icon, at the foot of a page many capture
   * bands tall, is filled base-light (#a9aeb1) on white at 400% zoom.
   * Expected: the icon contrast check reaches the last band and measures
   * that icon at about 2.2:1, below 3:1.
   */
  test("[IC-Z02] A pale last gallery icon at 400% zoom fails the icon contrast check", async () => {
    await withZoomedIcon("default", 4, async (page) => {
      await exampleIcons(page)
        .last()
        .evaluate((icon) => icon.style.setProperty("fill", "#a9aeb1"));
      await expect(paintEveryIcon(page, 243)).rejects.toThrow(
        /Icon 243 \(zoom_out\) rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    });
  });

  /**
   * Scenario: the last gallery icon, at the foot of a page several capture
   * bands tall, is filled base-light (#a9aeb1) on white at 125% zoom, where
   * a capture holds 1.25 image pixels per px.
   * Expected: the icon contrast check reaches the last band and measures
   * that icon at about 2.2:1, below 3:1.
   */
  test("[IC-Z01] A pale last gallery icon at 125% zoom fails the icon contrast check", async () => {
    await withZoomedIcon("default", 1.25, async (page) => {
      await exampleIcons(page)
        .last()
        .evaluate((icon) => icon.style.setProperty("fill", "#a9aeb1"));
      await expect(paintEveryIcon(page, 243)).rejects.toThrow(
        /Icon 243 \(zoom_out\) rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    });
  });

  /**
   * Scenario: the sizes story's first paragraph is pinned to half the
   * viewport's width with its overflow hidden at 200% zoom, so its text is
   * cut off at the right.
   * Expected: the text fit check reports the paragraph's text clipped.
   */
  test("[IC-Z01] Story text cut off at 200% zoom fails the text fit check", async () => {
    await withZoomedIcon("sizes", 2, async (page) => {
      await page.addStyleTag({
        content:
          "#icon-example p:first-child { width: 4em !important; overflow: hidden !important; white-space: nowrap !important; }",
      });
      await expect(expectStoryTextFits(page, "sizes")).rejects.toThrow(
        /Text is clipped by P: An icon relative to font size/,
      );
    });
  });
});
