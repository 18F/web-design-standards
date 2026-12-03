import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-prose/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { capturePageAtZoom } from "#support/pixels.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectProseFits,
  expectProseMarkersBesideItems,
  expectTableReachable,
  expectTextReflows,
} from "#components/usa-prose/fit.mjs";
import {
  expectActualZoom,
  openZoomedProse,
} from "#components/usa-prose/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens the example in a fresh browser profile at `factor` browser zoom,
 * checks the zoom took effect and closes it after `run`.
 */
async function withZoomedProse(factor, run) {
  const zoomed = await openZoomedProse(server.url, {
    variant: "default",
    factor,
  });
  try {
    await expectActualZoom(zoomed, factor);
    await run(zoomed.page);
  } finally {
    await zoomed.close();
  }
}

describe("default variant", () => {
  /**
   * Scenario: 125%, 150%, 175% and 200% browser zoom.
   * Expected: at each level every heading, paragraph, list item, the caption
   * and every table cell is painted, unclipped and clear of the others
   * without horizontal scrolling, and every marker stays beside its item.
   */
  test("[PR-Z01] Every block and marker fits from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await withZoomedProse(factor, async (page) => {
        await expectProseFits(page);
        await expectProseMarkersBesideItems(page, capturePageAtZoom);
      });
  });

  /**
   * Scenario: 400% browser zoom of a 1280px window, a 320px viewport.
   * Expected: headings, paragraphs and list items wrap inside the viewport,
   * their text stays painted, unclipped and clear of the other blocks, and
   * every marker stays beside its item.
   */
  test("[PR-Z02] Headings, paragraphs and list items wrap inside the viewport at 400% zoom", async () => {
    await withZoomedProse(4, async (page) => {
      await expectTextReflows(page);
      await expectProseMarkersBesideItems(page, capturePageAtZoom);
    });
  });

  /**
   * Scenario: 400% browser zoom of a 1280px window.
   * Expected: the caption and every cell lie inside the viewport, or inside
   * a scroll container that does, so no part of the table is cut off.
   */
  test(
    "[PR-Z02] The caption and every table cell stay readable at 400% zoom",
    { tags: ["PR-TABLE-CLIPPED"] },
    async () => {
      await withZoomedProse(4, expectTableReachable);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: 200% browser zoom with the paragraphs held to a 1.5em height
   * and hidden overflow.
   * Expected: the fit check rejects the clipped paragraph text.
   */
  test(
    "[PR-Z01] A fixed-height paragraph at 200% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedProse(2, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-prose > p { height: 1.5em !important; overflow: hidden !important; }",
        });
        await expect(expectProseFits(page)).rejects.toThrow(
          /Text is clipped by P/,
        );
      });
    },
  );

  /**
   * Scenario: 400% browser zoom with the paragraphs set to
   * `white-space: nowrap`.
   * Expected: the reflow check rejects paragraph text outside the viewport.
   */
  test(
    "[PR-Z02] A paragraph that cannot wrap at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await withZoomedProse(4, async (page) => {
        await page.addStyleTag({
          content: ".usa-prose > p { white-space: nowrap !important; }",
        });
        await expect(expectTextReflows(page)).rejects.toThrow(
          "ends outside the viewport",
        );
      });
    },
  );

  /**
   * Scenario: 400% browser zoom with the paragraphs held to a 1.5em height
   * and hidden overflow.
   * Expected: the reflow check rejects the paragraph text clipped by its box.
   */
  test(
    "[PR-Z02] A fixed-height paragraph at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await withZoomedProse(4, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-prose > p { height: 1.5em !important; overflow: hidden !important; }",
        });
        await expect(expectTextReflows(page)).rejects.toThrow(
          /Text is clipped by P/,
        );
      });
    },
  );

  /**
   * Scenario: every list gets `list-style-type: none` at 400% zoom.
   * Expected: the marker check rejects items with no ink beside them.
   */
  test(
    "[PR-Z02] A list without markers at 400% zoom fails the marker check",
    { tags: ["control"] },
    async () => {
      await withZoomedProse(4, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-prose :is(ul, ol) { list-style-type: none !important; }",
        });
        await expect(
          expectProseMarkersBesideItems(page, capturePageAtZoom),
        ).rejects.toThrow("marker is not painted beside the item");
      });
    },
  );
});
