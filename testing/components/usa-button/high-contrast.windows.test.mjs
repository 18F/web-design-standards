import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-button/fixture.mjs";
import { expectDisabledUseGrayText } from "#support/forced-colors.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectEnabledTextContrast,
  expectFocusRingOnEachFocusableButton,
  expectForcedBoundaries,
  expectUnstyledUnderlinedInEachState,
} from "#components/usa-button/assertions.mjs";

const { withInstalledPalette, openVariant, expectBrowserFollowsPalette } =
  createWindowsContrast({ component: "button", startFixtureServer });

/** Unstyled buttons have no box to bound; their labels and rings stay. */
async function expectUnstyledLabelsAndRings(page) {
  await expectEnabledTextContrast(page, "installed palette");
  await expectFocusRingOnEachFocusableButton(page);
}

async function expectBoundariesAndRings(page) {
  await expectForcedBoundaries(page);
  await expectFocusRingOnEachFocusableButton(page);
}

/**
 * Scenario: a disposable Windows runner with the installed light contrast
 * palette, a headed browser that follows it, and real keyboard focus.
 * Expected: every enabled boxed button's edge is at least 3:1 against the
 * page, labels are at least 4.5:1 and focus paints a ring; unstyled buttons
 * stay underlined in every state; disabled and aria-disabled buttons use
 * GrayText and enabled ones do not.
 */
describe("installed light palette", () => {
  describe("default variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "default");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectBoundariesAndRings(page);
      });
    });

    test("[BT-W03] Disabled buttons use GrayText", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "default");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectDisabledUseGrayText(page, { selector: ".usa-button" });
      });
    });
  });

  describe("outline variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "outline");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectBoundariesAndRings(page);
      });
    });

    /**
     * Scenario: with the installed Windows light high-contrast palette, read
     * the text and border colors of each outline story button.
     * Expected: the disabled and aria-disabled outline buttons paint text and
     * border in GrayText, like native disabled controls; enabled ones do not.
     */
    test(
      "[BT-W03] Disabled buttons use GrayText",
      { tags: ["BT-OUTLINE-DISABLED-FORCED-COLORS"] },
      async () => {
        await withInstalledPalette("light", async ({ page, windows }) => {
          await openVariant(page, "outline");
          await expectBrowserFollowsPalette(page, windows, "light");
          await expectDisabledUseGrayText(page, { selector: ".usa-button" });
        });
      },
    );
  });

  describe("unstyled variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectUnstyledLabelsAndRings(page);
      });
    });

    test("[BT-W02] Unstyled buttons stay underlined", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectUnstyledUnderlinedInEachState(page);
      });
    });

    test("[BT-W03] Disabled buttons use GrayText", async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectDisabledUseGrayText(page, { selector: ".usa-button" });
      });
    });
  });
});

/**
 * Scenario: a disposable Windows runner with the installed dark contrast
 * palette, a headed browser that follows it, and real keyboard focus.
 * Expected: every enabled boxed button's edge is at least 3:1 against the
 * page, labels are at least 4.5:1 and focus paints a ring; unstyled buttons
 * stay underlined in every state; disabled and aria-disabled buttons use
 * GrayText and enabled ones do not.
 */
describe("installed dark palette", () => {
  describe("default variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "default");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectBoundariesAndRings(page);
      });
    });

    test("[BT-W03] Disabled buttons use GrayText", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "default");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectDisabledUseGrayText(page, { selector: ".usa-button" });
      });
    });
  });

  describe("outline variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "outline");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectBoundariesAndRings(page);
      });
    });

    /**
     * Scenario: with the installed Windows dark high-contrast palette, read
     * the text and border colors of each outline story button.
     * Expected: the disabled and aria-disabled outline buttons paint text and
     * border in GrayText, like native disabled controls; enabled ones do not.
     */
    test(
      "[BT-W03] Disabled buttons use GrayText",
      { tags: ["BT-OUTLINE-DISABLED-FORCED-COLORS"] },
      async () => {
        await withInstalledPalette("dark", async ({ page, windows }) => {
          await openVariant(page, "outline");
          await expectBrowserFollowsPalette(page, windows, "dark");
          await expectDisabledUseGrayText(page, { selector: ".usa-button" });
        });
      },
    );
  });

  describe("unstyled variant", () => {
    test("[BT-W01] Button boundaries, labels and focus rings stay visible", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectUnstyledLabelsAndRings(page);
      });
    });

    test("[BT-W02] Unstyled buttons stay underlined", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectUnstyledUnderlinedInEachState(page);
      });
    });

    test("[BT-W03] Disabled buttons use GrayText", async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "unstyled");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectDisabledUseGrayText(page, { selector: ".usa-button" });
      });
    });
  });
});
