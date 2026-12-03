import { describe } from "vitest";
import { test, expect } from "#components/usa-tag/browser.mjs";
import { expectTextContrast } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";

const tag = (page) => page.locator(".usa-tag");

/**
 * Scenario: emulate forced colors and open the story.
 * Expected: the browser replaces authored colors with system colors, so the
 * contrast check that follows measures the forced palette.
 */
async function openForced(page, openTag, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openTag(variant);
  await expectForcedColorsApplied(page);
}

describe("default variant", () => {
  /**
   * Expected: the white tag text has at least 4.5:1 contrast with the dark
   * gray background the tag paints behind it.
   */
  test("[TG-V01] Tag text has at least 4.5:1 contrast with its background", async ({
    page,
    openTag,
  }) => {
    await openTag();
    await expectTextContrast(tag(page));
  });

  /**
   * Scenario: the tag's background is painted rgb(170, 170, 170) behind its
   * white text.
   * Expected: the text contrast check rejects the pale background.
   */
  test(
    "[TG-V01] A pale tag background fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openTag();
      await page.addStyleTag({
        content:
          ".usa-tag { background-color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectTextContrast(tag(page))).rejects.toThrow(
        "must contrast at least 4.5:1 with its background",
      );
    },
  );
});

describe("big variant", () => {
  test("[TG-V01] Tag text has at least 4.5:1 contrast with its background", async ({
    page,
    openTag,
  }) => {
    await openTag("big");
    await expectTextContrast(tag(page));
  });
});

/**
 * Playwright WebKit matches the forced-colors media query without replacing
 * colors, so WEBKIT-FORCED-COLORS switches it off.
 * Scenario: emulate forced colors and measure the tag's text against the
 * background it paints.
 * Expected: the text keeps at least 4.5:1 contrast in system colors.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TG-V02] Tag text has at least 4.5:1 contrast with its background in forced colors", async ({
      page,
      openTag,
    }) => {
      await openForced(page, openTag, "default");
      await expectTextContrast(tag(page), { state: "forced colors" });
    });

    /**
     * Scenario: in forced colors the tag opts out of system colors and
     * paints its text the same gray as its background.
     * Expected: the text contrast check rejects the text that disappears
     * into its background.
     */
    test(
      "[TG-V02] Tag text matching its background in forced colors fails the text contrast check",
      { tags: ["control"] },
      async ({ page, openTag }) => {
        await openForced(page, openTag, "default");
        await page.addStyleTag({
          content:
            ".usa-tag { forced-color-adjust: none !important; color: rgb(86, 92, 101) !important; }",
        });
        await expect(
          expectTextContrast(tag(page), { state: "forced colors" }),
        ).rejects.toThrow("(forced colors) must contrast at least 4.5:1");
      },
    );
  },
);

/**
 * Playwright WebKit matches the forced-colors media query without replacing
 * colors, so WEBKIT-FORCED-COLORS switches it off.
 * Scenario: emulate forced colors and measure the big tag's text against the
 * background it paints.
 * Expected: the text keeps at least 4.5:1 contrast in system colors.
 */
describe(
  "big variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TG-V02] Tag text has at least 4.5:1 contrast with its background in forced colors", async ({
      page,
      openTag,
    }) => {
      await openForced(page, openTag, "big");
      await expectTextContrast(tag(page), { state: "forced colors" });
    });
  },
);
