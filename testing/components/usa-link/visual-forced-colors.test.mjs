import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectExternalIconsPainted,
  expectFocusPaintedOnEveryLink,
  expectUnderlinedInEachState,
} from "#components/usa-link/assertions.mjs";

/**
 * Scenario: emulate forced colors and open a variant.
 * Expected: the browser replaces authored colors with system colors, so the
 * checks that follow measure the forced palette.
 */
async function openForced(page, openLink, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openLink(variant);
  await expectForcedColorsApplied(page);
}

/**
 * Scenario: emulate forced colors in the default story and check the focus
 * rings, the underlines and the external icons.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[LK-V06] Forced colors keep a focus ring on every link at 1280px and 320px", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await expectFocusPaintedOnEveryLink(page, "default");
    });

    test("[LK-V07] Forced colors keep every link underlined idle, hovered, pressed and focused", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await expectUnderlinedInEachState(page, "default");
    });

    /**
     * Scenario: emulate forced colors and, at 1280px and at 320px, hide the
     * icon after each external link and compare the pixels.
     * Expected: each icon still paints at least 20 pixels at 3:1 against the
     * Canvas behind it, so the mark that says a link leaves the site is not
     * lost in high-contrast mode.
     */
    test(
      "[LK-V08] Forced colors keep the external link icon visible at 1280px and 320px",
      { tags: ["LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS"] },
      async ({ page, openLink }) => {
        await openForced(page, openLink, "default");
        await expectExternalIconsPainted(page, "default");
      },
    );
  },
);

/**
 * Scenario: emulate forced colors with the long labels, which wrap, and
 * check the focus rings and the external icons.
 * Expected: each stays visible in system colors on every line. WebKit
 * ignores emulated forced colors, so it has no forced palette to measure.
 */
describe(
  "consumer long-labels example in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[LK-V06] Forced colors keep a focus ring on every link at 1280px and 320px", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "long-labels");
      await expectFocusPaintedOnEveryLink(page, "long-labels");
    });

    /**
     * Scenario: emulate forced colors and, at 1280px and at 320px, hide the
     * icon after each wrapped external link and compare the pixels.
     * Expected: each icon still paints at least 20 pixels at 3:1 against the
     * Canvas behind it.
     */
    test(
      "[LK-V08] Forced colors keep the external link icon visible at 1280px and 320px",
      { tags: ["LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS"] },
      async ({ page, openLink }) => {
        await openForced(page, openLink, "long-labels");
        await expectExternalIconsPainted(page, "long-labels");
      },
    );
  },
);

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe(
  "negative controls",
  { tags: ["control", "WEBKIT-FORCED-COLORS"] },
  () => {
    /**
     * Scenario: with forced colors emulated, remove the focus ring from every
     * link, then run the forced-colors focus check.
     * Expected: the check rejects the first link's missing ring.
     */
    test("[LK-V06] A missing focus ring fails the forced-colors focus check", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await page.addStyleTag({
        content: "#link-example a:focus { outline-style: none !important; }",
      });
      await expect(
        expectFocusPaintedOnEveryLink(page, "default"),
      ).rejects.toThrow('Outline style on a "a text link"');
    });

    /**
     * Scenario: with forced colors emulated, remove the underline from every
     * link, then run the forced-colors underline check.
     * Expected: the check rejects the first link while idle.
     */
    test("[LK-V07] A link without an underline fails the forced-colors underline check", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await page.addStyleTag({
        content: "#link-example a { text-decoration: none !important; }",
      });
      await expect(
        expectUnderlinedInEachState(page, "default"),
      ).rejects.toThrow('"a text link" idle must paint an underline');
    });

    /**
     * Scenario: with forced colors emulated, remove the underline from each
     * link only while it has keyboard focus, then run the forced-colors
     * underline check.
     * Expected: the check rejects the first link while focused, though the
     * forced focus ring runs along the bottom of the link's box.
     */
    test("[LK-V07] A link that drops its underline on focus fails the forced-colors underline check", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await page.addStyleTag({
        content:
          "#link-example a:focus-visible { text-decoration: none !important; }",
      });
      await expect(
        expectUnderlinedInEachState(page, "default"),
      ).rejects.toThrow('"a text link" focused must paint an underline');
    });

    /**
     * Scenario: with forced colors emulated, remove the underline from each
     * link only while it is pressed, then run the forced-colors underline
     * check.
     * Expected: the check rejects the first link while pressed, though the
     * focus ring a press can bring runs along the bottom of the link's box.
     */
    test("[LK-V07] A link that drops its underline when pressed fails the forced-colors underline check", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await page.addStyleTag({
        content: "#link-example a:active { text-decoration: none !important; }",
      });
      await expect(
        expectUnderlinedInEachState(page, "default"),
      ).rejects.toThrow('"a text link" pressed must paint an underline');
    });

    /**
     * Scenario: with forced colors emulated, paint the external icon in the
     * Canvas color with forced colors turned off for it, as Chromium does,
     * then run the forced-colors icon check.
     * Expected: the check rejects the first external link's icon, which no
     * longer differs from the page.
     */
    test("[LK-V08] An icon painted in the Canvas color fails the forced-colors icon check", async ({
      page,
      openLink,
    }) => {
      await openForced(page, openLink, "default");
      await page.addStyleTag({
        content:
          ".usa-link--external::after { forced-color-adjust: none; background-color: Canvas !important; }",
      });
      await expect(expectExternalIconsPainted(page, "default")).rejects.toThrow(
        "External icon on link 3 at 1280px must be painted",
      );
    });
  },
);
