import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectForcedColorsKeepIcon,
  expectForcedColorsKeepTextAndFocus,
} from "#components/usa-alert/assertions.mjs";

describe("emergency variant", () => {
  /**
   * Scenario: with forced colors emulated, read the emergency alert's text
   * colors, look for the link's underline and Tab through every link at 1280px
   * and 320px.
   * Expected: forced colors apply, the text keeps its contrast, the link keeps
   * its underline and every link paints a focus ring on all four sides, line
   * by line where a link wraps.
   */
  test(
    "[AL-V06] Forced colors keep the text readable, the link underlined and a focus ring on every link",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("emergency");
      await expectForcedColorsKeepTextAndFocus(page, "emergency");
    },
  );

  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the emergency alert's
   * body with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("emergency");
      await expectForcedColorsKeepIcon(page, "emergency");
    },
  );
});

describe("error variant", () => {
  /**
   * Scenario: with forced colors emulated, read the error alert's text colors,
   * look for the link's underline and Tab through every link at 1280px and
   * 320px.
   * Expected: forced colors apply, the text keeps its contrast, the link
   * keeps its underline and every link paints a focus ring on all four
   * sides, line by line where a link wraps.
   */
  test(
    "[AL-V06] Forced colors keep the text readable, the link underlined and a focus ring on every link",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await expectForcedColorsKeepTextAndFocus(page, "error");
    },
  );

  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the error alert's body
   * with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await expectForcedColorsKeepIcon(page, "error");
    },
  );
});

describe("info variant", () => {
  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the info alert's body
   * with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("info");
      await expectForcedColorsKeepIcon(page, "info");
    },
  );
});

describe("no-header variant", () => {
  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the no-header alert's
   * body with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("no-header");
      await expectForcedColorsKeepIcon(page, "no-header");
    },
  );
});

describe("slim variant", () => {
  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the slim alert's body
   * with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("slim");
      await expectForcedColorsKeepIcon(page, "slim");
    },
  );
});

describe("success variant", () => {
  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the success alert's body
   * with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("success");
      await expectForcedColorsKeepIcon(page, "success");
    },
  );
});

describe("warning variant", () => {
  /**
   * The icon is a background color shown through a mask, and forced colors turn
   * that background color into the page background color.
   * Scenario: with forced colors emulated, screenshot the warning alert's body
   * with and without its type icon.
   * Expected: forced colors apply and the icon is still painted at 3:1 or more
   * against the forced background.
   * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
   */
  test(
    "[AL-V07] Forced colors keep the type icon visible",
    { tags: ["AL-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("warning");
      await expectForcedColorsKeepIcon(page, "warning");
    },
  );
});

describe("test variant", () => {
  /**
   * Scenario: with forced colors emulated, read the test alert's text colors,
   * look for the link's underline and Tab through every link at 1280px and
   * 320px.
   * Expected: forced colors apply, the text keeps its contrast, the link
   * keeps its underline and every link paints a focus ring on all four
   * sides, line by line where a link wraps.
   */
  test(
    "[AL-V06] Forced colors keep the text readable, the link underlined and a focus ring on every link",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("test");
      await expectForcedColorsKeepTextAndFocus(page, "test");
    },
  );
});

/**
 * Positive controls repair one detail and prove the named check accepts it.
 * Scenario: a story with one detail repaired, as each control describes.
 * Expected: the named check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: with forced colors emulated, paint the error alert's icon in
   * CanvasText and exempt it from forced colors, the repair a forced-colors
   * rule in the icon mixin would make, then run the forced-colors icon check.
   * Expected: the check accepts the icon, so the check can pass once the icon
   * keeps a system color.
   */
  test(
    "[AL-V07] An icon painted in CanvasText passes the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await page.addStyleTag({
        content:
          "@media (forced-colors: active) { .usa-alert__body::before { background-color: CanvasText !important; forced-color-adjust: none !important; } }",
      });
      await expectForcedColorsKeepIcon(page, "error");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: with forced colors emulated, remove the error alert's link
   * focus ring, then run the forced-colors check.
   * Expected: the check rejects the missing focus ring.
   */
  test(
    "[AL-V06] A missing focus ring fails the forced-colors check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-alert a:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsKeepTextAndFocus(page, "error"),
      ).rejects.toThrow(/Outline style on a "consectetur adipiscing"/);
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the error alert's link
   * underline, then run the forced-colors check.
   * Expected: the check rejects the link, which forced colors show in the
   * text color, so without its underline it looks like the text around it.
   */
  test(
    "[AL-V06] A link without its underline fails the forced-colors check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-alert a { text-decoration: none !important; }",
      });
      await expect(
        expectForcedColorsKeepTextAndFocus(page, "error"),
      ).rejects.toThrow(
        '"consectetur adipiscing" must paint an underline across its label',
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, paint the error alert's icon
   * light gray and exempt it from forced colors, then run the forced-colors
   * icon check.
   * Expected: the check rejects the icon's contrast with the forced
   * background.
   */
  test(
    "[AL-V07] A pale icon fails the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAlert("error");
      await page.addStyleTag({
        content:
          "@media (forced-colors: active) { .usa-alert__body::before { background-color: rgb(230, 230, 230) !important; forced-color-adjust: none !important; } }",
      });
      await expect(expectForcedColorsKeepIcon(page, "error")).rejects.toThrow(
        /The error icon contrast/,
      );
    },
  );
});
