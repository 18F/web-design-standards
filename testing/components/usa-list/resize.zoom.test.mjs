import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-list/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import {
  expectItemsFit,
  expectListsStacked,
  expectListMarkersBesideItems,
  lengthenItems,
} from "#components/usa-list/fit.mjs";
import { capturePageAtZoom } from "#support/pixels.mjs";
import {
  expectActualZoom,
  openZoomedList,
} from "#components/usa-list/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens a variant or integration in a fresh browser profile at `factor`
 * browser zoom and closes it after `run`.
 */
async function withZoomedList(variant, factor, run) {
  const zoomed = await openZoomedList(server.url, { variant, factor });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

describe("default variant", () => {
  /**
   * Scenario: 200% browser zoom, the three columns still side by side.
   * Expected: items are unclipped and do not overlap, and every bullet and
   * number stays visible beside its item.
   */
  test("[LS-Z01] Items and their markers fit at 200% zoom", async () => {
    await withZoomedList("default", 2, async (zoomed) => {
      await expectActualZoom(zoomed, 2);
      await expectItemsFit(zoomed.page, 9);
      await expectListMarkersBesideItems(zoomed.page, capturePageAtZoom);
    });
  });

  /**
   * Scenario: 400% browser zoom of a 1280px window, a 320px viewport.
   * Expected: the columns stack, items fit, markers and their indent stay
   * visible and nothing scrolls horizontally.
   */
  test("[LS-Z02] The columns stack and every marker stays visible at 400% zoom", async () => {
    await withZoomedList("default", 4, async (zoomed) => {
      await expectActualZoom(zoomed, 4);
      await expectListsStacked(zoomed.page);
      await expectItemsFit(zoomed.page, 9);
      await expectListMarkersBesideItems(zoomed.page, capturePageAtZoom);
    });
  });

  test("[LS-Z02] Long items wrap with their markers visible at 400% zoom", async () => {
    await withZoomedList("default", 4, async (zoomed) => {
      await expectActualZoom(zoomed, 4);
      await lengthenItems(zoomed.page);
      await expectListsStacked(zoomed.page);
      await expectItemsFit(zoomed.page, 9);
      await expectListMarkersBesideItems(zoomed.page, capturePageAtZoom);
    });
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: every list gets `list-style-type: none` at 400% zoom.
   * Expected: the marker check rejects items with no ink beside them.
   */
  test(
    "[LS-Z02] A list without markers at 400% zoom fails the marker check",
    { tags: ["control"] },
    async () => {
      await withZoomedList("default", 4, async (zoomed) => {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content: ".usa-list { list-style-type: none !important; }",
        });
        await expect(
          expectListMarkersBesideItems(zoomed.page, capturePageAtZoom),
        ).rejects.toThrow("marker is not painted beside the item");
      });
    },
  );

  /**
   * Scenario: the ordered list's padding shrinks to 1.5ch and it hides its
   * overflow at 400% zoom, so its numbers are clipped.
   * Expected: the marker check rejects ink at the clipping edge.
   */
  test(
    "[LS-Z02] A marker clipped by its list at 400% zoom fails the marker check",
    { tags: ["control"] },
    async () => {
      await withZoomedList("default", 4, async (zoomed) => {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content:
            "ol.usa-list { padding-left: 1.5ch !important; overflow: hidden !important; }",
        });
        await expect(
          expectListMarkersBesideItems(zoomed.page, capturePageAtZoom),
        ).rejects.toThrow("marker is cut off");
      });
    },
  );
});

describe("consumer nested example", () => {
  test("[LS-Z02] Nested items keep their indent and markers at 400% zoom", async () => {
    await withZoomedList("nested", 4, async (zoomed) => {
      await expectActualZoom(zoomed, 4);
      await lengthenItems(zoomed.page);
      await expectItemsFit(zoomed.page, 4);
      await expectListMarkersBesideItems(zoomed.page, capturePageAtZoom);
    });
  });
});
