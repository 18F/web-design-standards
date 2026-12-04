import { describe } from "vitest";
import { test, expect } from "#components/usa-icon-list/browser.mjs";
import { expectEachTextContrast } from "#support/color.mjs";
import {
  expectDoAndDontShapesDiffer,
  expectForcedColorsKeepIcons,
  expectIconsVisible,
} from "#components/usa-icon-list/paint.mjs";

/**
 * Every element in an item's text, the text block and each title, paragraph
 * and bold lead-in in it, and there are `count` of them, has at least 4.5:1
 * contrast with its background.
 */
async function expectItemTextContrast(page, count) {
  const text = page.locator(
    ".usa-icon-list__content, .usa-icon-list__content *",
  );
  expect(await text.count(), "Text elements").toBe(count);
  await expectEachTextContrast(text, { minimumCount: count });
}

describe("default variant", () => {
  test("[IL-V01] Item text has at least 4.5:1 contrast with its background", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    await expectItemTextContrast(page, 3);
  });

  test("[IL-V02] Every icon has at least 3:1 contrast with the page", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    await expectIconsVisible(page, 3);
  });

  /**
   * Expected: the two check circles share one shape and the cancel circle
   * differs from them, so do and don't items differ without their green and
   * red.
   */
  test("[IL-V03] The do and don't icons differ in shape, not only in color", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    await expectDoAndDontShapesDiffer(page);
  });

  /**
   * Scenario: emulate forced colors and open the default story.
   * Expected: the browser substitutes system colors, and every icon paints
   * with at least 3:1 contrast with the page.
   */
  test(
    "[IL-V04] Forced colors keep every icon visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("default");
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("custom-rich variant", () => {
  test("[IL-V01] Item text has at least 4.5:1 contrast with its background", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-rich");
    await expectItemTextContrast(page, 9);
  });

  test("[IL-V02] Every icon has at least 3:1 contrast with the page", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-rich");
    await expectIconsVisible(page, 3);
  });

  /**
   * Scenario: emulate forced colors and open the custom-rich story.
   * Expected: the browser substitutes system colors, and every icon paints
   * with at least 3:1 contrast with the page.
   */
  test(
    "[IL-V04] Forced colors keep every icon visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("custom-rich");
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("custom-size variant", () => {
  test("[IL-V01] Item text has at least 4.5:1 contrast with its background", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-size");
    await expectItemTextContrast(page, 6);
  });

  test("[IL-V02] Every icon has at least 3:1 contrast with the page", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-size");
    await expectIconsVisible(page, 3);
  });

  /**
   * Scenario: emulate forced colors and open the custom-size story.
   * Expected: the browser substitutes system colors, and every icon paints
   * with at least 3:1 contrast with the page.
   */
  test(
    "[IL-V04] Forced colors keep every icon visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("custom-size");
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("rich variant", () => {
  test("[IL-V01] Item text has at least 4.5:1 contrast with its background", async ({
    page,
    openIconList,
  }) => {
    await openIconList("rich");
    await expectItemTextContrast(page, 9);
  });

  test("[IL-V02] Every icon has at least 3:1 contrast with the page", async ({
    page,
    openIconList,
  }) => {
    await openIconList("rich");
    await expectIconsVisible(page, 3);
  });

  /**
   * Scenario: emulate forced colors and open the rich story.
   * Expected: the browser substitutes system colors, and every icon paints
   * with at least 3:1 contrast with the page.
   */
  test(
    "[IL-V04] Forced colors keep every icon visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("rich");
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("simple variant", () => {
  test("[IL-V01] Item text has at least 4.5:1 contrast with its background", async ({
    page,
    openIconList,
  }) => {
    await openIconList("simple");
    await expectItemTextContrast(page, 4);
  });

  test("[IL-V02] Every icon has at least 3:1 contrast with the page", async ({
    page,
    openIconList,
  }) => {
    await openIconList("simple");
    await expectIconsVisible(page, 4);
  });

  /**
   * Scenario: emulate forced colors and open the simple story.
   * Expected: the browser substitutes system colors, and every icon paints
   * with at least 3:1 contrast with the page.
   */
  test(
    "[IL-V04] Forced colors keep every icon visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("simple");
      await expectForcedColorsKeepIcons(page, 4);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's item text is painted rgb(170, 170, 170).
   * Expected: the text contrast check rejects the pale text.
   */
  test(
    "[IL-V01] Pale item text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page.addStyleTag({
        content:
          ".usa-icon-list__content { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectItemTextContrast(page, 3)).rejects.toThrow(
        "must contrast at least 4.5:1 with its background",
      );
    },
  );

  /**
   * Scenario: the default story's icons are painted rgb(200, 200, 200), about
   * 1.7:1 with the white page.
   * Expected: the icon paint check rejects the first icon's contrast.
   */
  test(
    "[IL-V02] A pale icon fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page.addStyleTag({
        content:
          ".usa-icon-list__icon { color: rgb(200, 200, 200) !important; }",
      });
      await expect(expectIconsVisible(page, 3)).rejects.toThrow(
        /Icon 1 \(Wash your hands.*\) contrast, rgb\(200, 200, 200\) on rgb\(255, 255, 255\)/,
      );
    },
  );

  /**
   * Scenario: every icon in the default story points at a symbol the sprite
   * does not have, so nothing is drawn.
   * Expected: the icon paint check rejects the first icon with no ink.
   */
  test(
    "[IL-V02] An icon missing from the sprite fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__icon use")
        .evaluateAll((uses) =>
          uses.forEach((use) =>
            use.setAttribute("href", "./img/sprite.svg#missing"),
          ),
        );
      await expect(expectIconsVisible(page, 3)).rejects.toThrow(
        /Icon 1 \(Wash your hands.*\) must paint visible pixels/,
      );
    },
  );

  /**
   * Scenario: the default story's don't item shows a check circle like the
   * two do items, so only its red tells it apart.
   * Expected: the shape check rejects the don't icon matching the do icons.
   */
  test(
    "[IL-V03] A don't icon with the do shape fails the shape check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__icon use")
        .nth(2)
        .evaluate((use) =>
          use.setAttribute("href", "./img/sprite.svg#check_circle"),
        );
      await expect(expectDoAndDontShapesDiffer(page)).rejects.toThrow(
        "Shape difference between do icon 1 and the don't icon",
      );
    },
  );

  /**
   * Scenario: emulate forced colors on the default story with its icons
   * opted out of forced colors and painted Canvas, the page color.
   * Expected: the icon paint check rejects the first icon with no ink.
   */
  test(
    "[IL-V04] An icon painted the page color in forced colors fails the icon paint check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIconList("default");
      await page.addStyleTag({
        content:
          ".usa-icon-list__icon .usa-icon { forced-color-adjust: none !important; color: Canvas !important; }",
      });
      await expect(expectForcedColorsKeepIcons(page, 3)).rejects.toThrow(
        /Icon 1 \(Wash your hands.*\) in forced colors must paint visible pixels/,
      );
    },
  );
});
