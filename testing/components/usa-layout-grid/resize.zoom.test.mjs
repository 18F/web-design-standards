import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-layout-grid/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import {
  cellText,
  documentationText,
  expectGridTextFits,
} from "#components/usa-layout-grid/fit.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";
import {
  expectActualZoom,
  openZoomedLayoutGrid,
} from "#components/usa-layout-grid/zoom.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";

const server = useFixtureServer(startFixtureServer);

const cells = '[class*="grid-col"]:not(:has([class*="grid-col"]))';
const desktopBreakpoint = 1024;

/**
 * Opens a fresh browser profile at each factor and runs `check` on the zoomed
 * page with its CSS viewport width. `style` breaks the page for a control.
 */
async function atEachZoom(variant, factors, check, style) {
  for (const factor of factors) {
    const zoomed = await openZoomedLayoutGrid(server.url, { variant, factor });
    try {
      const { width } = await expectActualZoom(zoomed, factor);
      if (factor === 4) expect(width, "Zoomed viewport width").toBe(320);
      if (style) await zoomed.page.addStyleTag({ content: style });
      await check(zoomed.page, width);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await zoomed.close();
    }
  }
}

const consumerFits = (page) =>
  expectGridTextFits(page, { selector: cellText, count: 18 });

/**
 * Below the desktop breakpoint the documentation page shows its second
 * sidenav, below the main content.
 */
const documentationFits = (page, width) =>
  expectGridTextFits(page, {
    selector:
      width >= desktopBreakpoint
        ? documentationText.desktop
        : documentationText.small,
    count: 19,
  });

describe("consumer grid example", () => {
  /**
   * Scenario: Chromium tab zoom at 125%, 150%, 175% and 200% on responsive,
   * fixed, auto and fill columns, offsets, a large gap and a nested grid.
   * Expected: all column text is painted, unclipped, not overlapping and
   * inside the viewport, and the page cannot be scrolled horizontally.
   */
  test("[LG-Z01] Column text fits from 125% to 200% zoom", async () => {
    await atEachZoom("grid", resizeFactors, consumerFits);
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px viewport.
   * Expected: responsive columns stack exactly as at a 320px viewport, read
   * in DOM order, and all text fits.
   */
  test("[LG-Z02] Columns stack in reading order and their text fits at 400% zoom", async () => {
    await atEachZoom("grid", [4], async (page) => {
      await expectReadingOrder(page.locator(cells), {
        count: 18,
        lines: [1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 2, 2, 1],
      });
      await consumerFits(page);
    });
  });

  /**
   * Scenario: the paragraphs in `grid-col-8` columns get `white-space: nowrap`
   * at 400% zoom.
   * Expected: the reflow check rejects text that extends outside its block.
   */
  test(
    "[LG-Z02] A fixed column whose text cannot wrap at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await expect(
        atEachZoom(
          "grid",
          [4],
          consumerFits,
          ".grid-col-8 > p { white-space: nowrap !important; }",
        ),
      ).rejects.toThrow("Text extends outside block");
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: Chromium tab zoom at 125%, 150%, 175% and 200% on the shipped
   * documentation page. At 125% zoom the viewport is 1024px and the sidenav
   * sits beside the main content; above that it moves below.
   * Expected: headings, paragraphs and the shown sidenav's links are painted,
   * unclipped, not overlapping and inside the viewport.
   */
  test("[LG-Z01] Main content and sidenav text fit from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, documentationFits);
  });

  /**
   * Scenario: Chromium tab zoom at 400% of the shipped documentation page, a
   * 320px viewport with the sidenav below the main content.
   * Expected: headings, paragraphs and the shown sidenav's links fit.
   */
  test("[LG-Z02] Main content and sidenav text fit at 400% zoom", async () => {
    await atEachZoom("default", [4], documentationFits);
  });
});
