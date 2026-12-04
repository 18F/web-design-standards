import { describe, expect, test } from "vitest";
import {
  fontsBlockCount,
  fontsBlocks,
  spacingBlockCount,
  spacingBlocks,
  startFixtureServer,
} from "#components/usa-typography/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import {
  expectTableTextReachable,
  expectTextFits,
} from "#components/usa-typography/fit.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";
import {
  expectActualZoom,
  openZoomedTypography,
} from "#components/usa-typography/zoom.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens a fresh browser profile at each factor and runs `check` on the zoomed
 * page. `style` breaks the page for a control.
 */
async function atEachZoom(variant, factors, check, style) {
  for (const factor of factors) {
    const zoomed = await openZoomedTypography(server.url, { variant, factor });
    try {
      const { width } = await expectActualZoom(zoomed, factor);
      if (factor === 4) expect(width, "Zoomed viewport width").toBe(320);
      if (style) await zoomed.page.addStyleTag({ content: style });
      await check(zoomed.page);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await zoomed.close();
    }
  }
}

/** All text, the table's caption, headers and cells included, fits. */
const allTextFits = (variant) => (page) =>
  expectTextFits(page, variant, { table: true });

describe("default variant", () => {
  /**
   * Scenario: Chromium tab zoom at 125%, 150%, 175% and 200% on the type
   * setting example.
   * Expected: every heading, paragraph, list item, caption and cell is
   * painted, unclipped, not overlapping and inside the viewport, and the
   * page cannot be scrolled horizontally.
   */
  test("[TY-Z01] All text, the table included, fits from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, allTextFits("default"));
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px viewport.
   * Expected: every heading, paragraph and list item outside the table fits.
   */
  test("[TY-Z02] Heading, paragraph and list text fits at 400% zoom", async () => {
    await atEachZoom("default", [4], (page) => expectTextFits(page, "default"));
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px
   * viewport, where the table is wider than the viewport.
   * Expected: the caption, headers and cells show their text inside the
   * viewport, or in a scroll container inside it.
   */
  test(
    "[TY-Z02] Table text is inside the viewport or a scroll container at 400% zoom",
    { tags: ["TY-TABLE-CLIPPED"] },
    async () => {
      await atEachZoom("default", [4], expectTableTextReachable);
    },
  );

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the section heading's paragraph gets `white-space: nowrap` at
   * 400% zoom.
   * Expected: the reflow check rejects text that extends outside its block.
   */
  test(
    "[TY-Z02] A paragraph that cannot wrap at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await expect(
        atEachZoom(
          "default",
          [4],
          (page) => expectTextFits(page, "default"),
          ".example-spacing > h3 + p { white-space: nowrap !important; }",
        ),
      ).rejects.toThrow("Text extends outside block");
    },
  );

  /**
   * Scenario: the section heading's paragraph is held to one line with a
   * 1.5em maximum height and hidden overflow at 200% zoom.
   * Expected: the reflow check rejects text clipped by its paragraph.
   */
  test(
    "[TY-Z01] A paragraph held to one line at 200% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await expect(
        atEachZoom(
          "default",
          [2],
          allTextFits("default"),
          ".example-spacing > h3 + p { max-height: 1.5em !important; overflow: hidden !important; }",
        ),
      ).rejects.toThrow("Text is clipped by P");
    },
  );
});

describe("headings variant", () => {
  test("[TY-Z01] All text, the table included, fits from 125% to 200% zoom", async () => {
    await atEachZoom("headings", resizeFactors, allTextFits("headings"));
  });

  test("[TY-Z02] Heading, paragraph and list text fits at 400% zoom", async () => {
    await atEachZoom("headings", [4], (page) =>
      expectTextFits(page, "headings"),
    );
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px
   * viewport, where the table is wider than the viewport.
   * Expected: the caption, headers and cells show their text inside the
   * viewport, or in a scroll container inside it.
   */
  test(
    "[TY-Z02] Table text is inside the viewport or a scroll container at 400% zoom",
    { tags: ["TY-TABLE-CLIPPED"] },
    async () => {
      await atEachZoom("headings", [4], expectTableTextReachable);
    },
  );
});

describe("line-length variant", () => {
  test("[TY-Z01] The paragraph fits from 125% to 200% zoom", async () => {
    await atEachZoom("line-length", resizeFactors, (page) =>
      expectTextFits(page, "line-length"),
    );
  });

  test("[TY-Z02] The paragraph fits at 400% zoom", async () => {
    await atEachZoom("line-length", [4], (page) =>
      expectTextFits(page, "line-length"),
    );
  });
});

describe("spacing variant", () => {
  test("[TY-Z01] Column and section text fits from 125% to 200% zoom", async () => {
    await atEachZoom("spacing", resizeFactors, (page) =>
      expectTextFits(page, "spacing"),
    );
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px viewport.
   * Expected: the grid columns stack as at a 320px viewport, read in DOM
   * order, and their text fits.
   */
  test("[TY-Z02] Columns stack in reading order and their text fits at 400% zoom", async () => {
    await atEachZoom("spacing", [4], async (page) => {
      await expectReadingOrder(page.locator(spacingBlocks), {
        count: spacingBlockCount,
        lines: [1, 1, 1, 1, 1, 1, 1, 1],
      });
      await expectTextFits(page, "spacing");
    });
  });
});

describe("fonts variant", () => {
  test("[TY-Z01] Heading, description and specimen text fits from 125% to 200% zoom", async () => {
    await atEachZoom("fonts", resizeFactors, (page) =>
      expectTextFits(page, "fonts"),
    );
  });

  /**
   * Scenario: Chromium tab zoom at 400% of a 1280px window, a 320px viewport.
   * Expected: each typeface's description and specimen columns stack under
   * its heading, read in DOM order, and their text fits.
   */
  test("[TY-Z02] Columns stack in reading order and their text fits at 400% zoom", async () => {
    await atEachZoom("fonts", [4], async (page) => {
      await expectReadingOrder(page.locator(fontsBlocks), {
        count: fontsBlockCount,
        lines: [1, 1, 1, 1, 1, 1],
      });
      await expectTextFits(page, "fonts");
    });
  });
});

describe("consumer display example", () => {
  test("[TY-Z01] Display, intro, paragraph and list text fits from 125% to 200% zoom", async () => {
    await atEachZoom("display", resizeFactors, (page) =>
      expectTextFits(page, "display"),
    );
  });

  test("[TY-Z02] Display, intro, paragraph and list text fits at 400% zoom", async () => {
    await atEachZoom("display", [4], (page) => expectTextFits(page, "display"));
  });
});

describe("consumer dark background example", () => {
  test("[TY-Z01] Paragraph, link and span text fits from 125% to 200% zoom", async () => {
    await atEachZoom("dark-background", resizeFactors, (page) =>
      expectTextFits(page, "dark-background"),
    );
  });

  test("[TY-Z02] Paragraph, link and span text fits at 400% zoom", async () => {
    await atEachZoom("dark-background", [4], (page) =>
      expectTextFits(page, "dark-background"),
    );
  });
});
