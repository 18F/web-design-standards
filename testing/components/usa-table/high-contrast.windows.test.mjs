import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { expectForcedColorsKeepSortCues } from "#components/usa-table/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "table",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette,
 * the sortable table story and actual Tab navigation to a sort button.
 * Expected: the sort icons paint with at least 3:1 contrast with the header
 * and keep their unsorted, ascending and descending shapes, and keyboard
 * focus on the first scroll container and sort button paints a ring in a
 * system color with at least 3:1 contrast with the page.
 */
async function expectPaletteKeepsSortCuesVisible(palette) {
  await withVariantInPalette(
    palette,
    "sortable",
    expectForcedColorsKeepSortCues,
  );
}

describe("installed light palette", () => {
  describe("sortable variant", () => {
    test(
      "[TB-W01] Sort icons and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsSortCuesVisible("light");
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("sortable variant", () => {
    /**
     * Scenario: the sortable story in an installed dark palette, where the
     * header behind the sort icons turns black.
     * Expected: every sort icon keeps at least 3:1 contrast with the header,
     * and keyboard focus paints a visible ring.
     */
    test(
      "[TB-W01] Sort icons and keyboard focus stay visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["TB-SORT-ICON-CONTRAST-FORCED-COLORS"],
      },
      async () => {
        await expectPaletteKeepsSortCuesVisible("dark");
      },
    );
  });
});
