import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { capturePageAtZoom } from "#support/pixels.mjs";
import {
  expectSummaryBoxMarkersBesideItems,
  expectSummaryBoxFits,
  lengthenSummaryBox,
} from "#components/usa-summary-box/fit.mjs";
import { walkLinks } from "#components/usa-summary-box/summary-box.mjs";
import {
  expectActualZoom,
  openZoomedSummaryBox,
} from "#components/usa-summary-box/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the story at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the summary box, then Tab through
 * its links.
 * Expected: at each factor the heading, items and links fit unclipped inside
 * the box's border without horizontal scrolling, every bullet stays beside
 * its item, and Tab reaches every link in order with the content still
 * fitting.
 */
async function expectUsableAtEachZoom(factors, prepare = async () => {}) {
  for (const factor of factors) {
    const zoomed = await openZoomedSummaryBox(server.url, {
      variant: "default",
      factor,
    });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectSummaryBoxFits(zoomed.page);
      await expectSummaryBoxMarkersBesideItems(zoomed.page, capturePageAtZoom);
      await walkLinks(zoomed.page);
      await expectSummaryBoxFits(zoomed.page);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[SB-Z01] Content fits with bullets beside the items and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom(resizeFactors);
  });

  test("[SB-Z02] Content fits with bullets beside the items and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom([4]);
  });

  test("[SB-Z02] Long content wraps with bullets beside the items and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom([4], lengthenSummaryBox);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: hold the summary box to a fixed height with visible overflow
   * at 200% zoom.
   * Expected: the check rejects the text that runs past the box's border.
   */
  test(
    "[SB-Z01] A summary box of fixed height at 200% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom([2], (page) =>
          page.addStyleTag({
            content: ".usa-summary-box { height: 6rem !important; }",
          }),
        ),
      ).rejects.toThrow("Text extends outside label 1");
    },
  );

  /**
   * Scenario: keep the long third item on one line at 400% zoom.
   * Expected: the check rejects item text outside the viewport.
   */
  test(
    "[SB-Z02] An item that cannot wrap at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom([4], async (page) => {
          await lengthenSummaryBox(page);
          await page.addStyleTag({
            content:
              ".usa-summary-box li:nth-child(3) { white-space: nowrap !important; }",
          });
        }),
      ).rejects.toThrow("outside the viewport");
    },
  );

  /**
   * Scenario: remove the list's bullets at 400% zoom.
   * Expected: the check rejects items with no ink beside them.
   */
  test(
    "[SB-Z02] A list without bullets at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom([4], (page) =>
          page.addStyleTag({
            content:
              ".usa-summary-box .usa-list { list-style-type: none !important; }",
          }),
        ),
      ).rejects.toThrow("marker is not painted beside the item");
    },
  );
});
