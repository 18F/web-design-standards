import { describe } from "vitest";
import { test, expect } from "#components/usa-icon/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectBorderContrast,
  expectEachTextContrast,
  expectFocusRingContrastOnFocused,
  expectFocusRingPainted,
  expectTextContrast,
} from "#support/color.mjs";
import { tabTo } from "#support/focus.mjs";
import {
  exampleIcons,
  expectIconPainted,
  expectIconsPainted,
  sampledTiles,
} from "#components/usa-icon/paint.mjs";
import { copyButtons, filterField } from "#components/usa-icon/gallery.mjs";

/** The controls example's button and link, each holding one icon. */
const iconControls = (page) => page.locator("#icon-example :is(button, a)");

/**
 * The gallery's text: the filter label, the icon count and hint, and each
 * tile's icon name.
 */
const galleryText = (page) =>
  page.locator(
    "#icon-example :is(label, p[aria-live], .icon-example button span)",
  );

/**
 * The sizes story's text: both paragraphs, the table caption, the column
 * headers and the code in each row.
 */
const sizesText = (page) =>
  page.locator("#icon-example :is(p, caption, thead th, code)");

// The default gallery holds 243 icons. Its focus checks screenshot the filter
// and each sampled copy button, and its text check measures every tile's icon
// name, 245 elements and more. On the CI runner these have taken six times as
// long as locally, in Firefox 10 to 18 seconds and once past the 20 second
// default. The ceiling is at least 20 times the slowest local run, under 3
// seconds in macOS Firefox.
const galleryTimeout = 60000;

/**
 * Scenario: rest the pointer on each of `targets` at `indexes` in turn, each
 * holding the icon at the same index.
 * Expected: the icon paints with at least 3:1 contrast against the hovered
 * background, in the color its hovered text takes.
 */
async function expectHoveredIconsPainted(page, targets, indexes) {
  for (const index of indexes) {
    await targets.nth(index).hover();
    await expectIconPainted(page, index, { textColor: true });
  }
}

/**
 * Scenario: Tab from the sentinel before the gallery to the filter field,
 * then to the first, middle and last copy button, each scrolled to the
 * middle of the viewport once focused.
 * Expected: `check` passes on each focused control.
 */
async function forEachFocusedControl(page, check) {
  const buttons = copyButtons(page);
  const targets = [
    filterField(page),
    ...sampledTiles.map((index) => buttons.nth(index)),
  ];
  await page.locator("#before-icon").focus();
  for (const target of targets) {
    await tabTo(page, target, { limit: 250 });
    await target.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    await check(target);
  }
}

/**
 * Scenario: Tab to each sampled control.
 * Expected: its focus ring is painted on all four sides.
 */
const expectFocusRingsPainted = (page) =>
  forEachFocusedControl(page, (target) => expectFocusRingPainted(page, target));

/**
 * Scenario: Tab to each sampled control.
 * Expected: its focus ring contrasts at least 3:1 with the surface inside
 * and outside it.
 */
const expectFocusRingsContrast = (page) =>
  forEachFocusedControl(page, () => expectFocusRingContrastOnFocused(page));

/**
 * Scenario: Tab to the first copy button and press Enter, so the pointer
 * never rests on a tile.
 * Expected: the copied message has at least 4.5:1 contrast with its tile.
 */
async function expectCopiedMessageContrast(page) {
  await tabTo(page, copyButtons(page).first(), { from: "#before-icon" });
  await page.keyboard.press("Enter");
  await expectTextContrast(page.locator("#icon-copy-notice"));
}

/**
 * Scenario: rest the pointer on each sampled copy button, then click it.
 * Expected: the hovered tile's icon name, then its copied message, each has
 * at least 4.5:1 contrast with the hovered background.
 */
async function expectHoveredTextContrast(page) {
  for (const index of sampledTiles) {
    const button = copyButtons(page).nth(index);
    await button.hover();
    await expectTextContrast(button.locator("span"), { state: "hovered" });
    await button.click();
    await expectTextContrast(page.locator("#icon-copy-notice"), {
      state: "hovered",
    });
  }
}

describe("default variant", () => {
  test("[IC-V01] Each icon has at least 3:1 contrast with its background", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectIconsPainted(page, { count: 243 });
  });

  /**
   * Scenario: rest the pointer on the first, middle and last copy button.
   * Expected: each tile's icon paints at least 3:1 against the hovered tile,
   * in its hovered text color.
   */
  test("[IC-V01-hover] Each icon has at least 3:1 contrast when hovered", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectHoveredIconsPainted(page, copyButtons(page), sampledTiles);
  });

  test(
    "[IC-V03] Keyboard focus paints a ring on the filter and each sampled copy button",
    { timeout: galleryTimeout },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await expectFocusRingsPainted(page);
    },
  );

  test(
    "[IC-V04] The focus ring has at least 3:1 contrast on the filter and each sampled copy button",
    { timeout: galleryTimeout },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await expectFocusRingsContrast(page);
    },
  );

  /**
   * Scenario: measure the filter label, the icon count and hint and every
   * tile's icon name, then show the first tile's copied message from the
   * keyboard.
   * Expected: each has at least 4.5:1 contrast with its background.
   */
  test(
    "[IC-V05] Text has at least 4.5:1 contrast",
    { timeout: galleryTimeout },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await expectEachTextContrast(galleryText(page), { minimumCount: 245 });
      await expectCopiedMessageContrast(page);
    },
  );

  test("[IC-V05-hover] Text has at least 4.5:1 contrast when hovered", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectHoveredTextContrast(page);
  });

  test("[IC-V06] The filter field border has at least 3:1 contrast", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectBorderContrast(filterField(page));
  });
});

describe("sizes variant", () => {
  test("[IC-V01] Each icon has at least 3:1 contrast with its background", async ({
    page,
    openIcon,
  }) => {
    await openIcon("sizes");
    await expectIconsPainted(page, { count: 9 });
  });

  /**
   * Scenario: measure both paragraphs, the table caption, each column header
   * and the code in every table cell.
   * Expected: each has at least 4.5:1 contrast with its background.
   */
  test("[IC-V05] Text has at least 4.5:1 contrast", async ({
    page,
    openIcon,
  }) => {
    await openIcon("sizes");
    await expectEachTextContrast(sizesText(page), { minimumCount: 28 });
  });
});

describe("consumer standalone example", () => {
  test("[IC-V01] Each icon has at least 3:1 contrast with its background", async ({
    page,
    openIcon,
  }) => {
    await openIcon("standalone");
    await expectIconsPainted(page, { count: 4 });
  });
});

describe("consumer controls example", () => {
  test("[IC-V01] Each icon has at least 3:1 contrast with its background", async ({
    page,
    openIcon,
  }) => {
    await openIcon("controls");
    await expectIconsPainted(page, { count: 2 });
  });

  test("[IC-V01-hover] Each icon has at least 3:1 contrast when hovered", async ({
    page,
    openIcon,
  }) => {
    await openIcon("controls");
    await expectHoveredIconsPainted(page, iconControls(page), [0, 1]);
  });
});

/**
 * Scenario: emulate forced colors, check that the browser substitutes system
 * colors, then measure every icon.
 * Expected: each icon paints its symbol in its own forced text color, with
 * at least 3:1 contrast against the background around it.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[IC-V02] Forced colors keep each icon painted in its text color", async ({
      page,
      openIcon,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIcon("default");
      await expectForcedColorsApplied(page);
      await expectIconsPainted(page, { count: 243, textColor: true });
    });
  },
);

/**
 * Scenario: emulate forced colors, check that the browser substitutes system
 * colors, then measure every icon.
 * Expected: each icon paints its symbol in its own forced text color, with
 * at least 3:1 contrast against the background around it.
 */
describe(
  "sizes variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[IC-V02] Forced colors keep each icon painted in its text color", async ({
      page,
      openIcon,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIcon("sizes");
      await expectForcedColorsApplied(page);
      await expectIconsPainted(page, { count: 9, textColor: true });
    });
  },
);

/**
 * Scenario: emulate forced colors, check that the browser substitutes system
 * colors, then measure every icon.
 * Expected: each icon paints its symbol in its own forced text color, with
 * at least 3:1 contrast against the background around it.
 */
describe(
  "consumer standalone example in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[IC-V02] Forced colors keep each icon painted in its text color", async ({
      page,
      openIcon,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIcon("standalone");
      await expectForcedColorsApplied(page);
      await expectIconsPainted(page, { count: 4, textColor: true });
    });
  },
);

/**
 * Scenario: emulate forced colors, check that the browser substitutes system
 * colors, then measure every icon.
 * Expected: each icon paints its symbol in its own forced text color, with
 * at least 3:1 contrast against the background around it.
 */
describe(
  "consumer controls example in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[IC-V02] Forced colors keep each icon painted in its text color", async ({
      page,
      openIcon,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIcon("controls");
      await expectForcedColorsApplied(page);
      await expectIconsPainted(page, { count: 2, textColor: true });
    });
  },
);

describe("negative controls", () => {
  /**
   * Scenario: the first sizes icon is filled base-light (#a9aeb1) on white.
   * Expected: the icon contrast check measures about 2.2:1, below 3:1.
   */
  test(
    "[IC-V01] A pale icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("sizes");
      await exampleIcons(page)
        .first()
        .evaluate((icon) => icon.style.setProperty("fill", "#a9aeb1"));
      await expect(expectIconsPainted(page, { count: 9 })).rejects.toThrow(
        /Icon 1 \(arrow_forward\) rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    },
  );

  /**
   * Scenario: the account settings link turns base-light (#a9aeb1) on hover.
   * Expected: the hovered icon check measures the link's icon at about
   * 2.2:1, below 3:1.
   */
  test(
    "[IC-V01-hover] An icon that turns pale on hover fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("controls");
      await page.addStyleTag({
        content: "#icon-example a:hover { color: #a9aeb1; }",
      });
      await expect(
        expectHoveredIconsPainted(page, iconControls(page), [0, 1]),
      ).rejects.toThrow(
        /Icon 2 \(settings\) rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    },
  );

  /**
   * Scenario: the account settings link's icon is filled primary (#005ea2),
   * the link's idle color, in place of `currentColor`, so it keeps that color
   * when the hovered link turns primary-dark (#1a4480).
   * Expected: the hovered icon check passes the icon's contrast but finds it
   * painted in its fixed fill, not its hovered text color.
   */
  test(
    "[IC-V01-hover] An icon that keeps its idle color on hover fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("controls");
      await exampleIcons(page)
        .last()
        .evaluate((icon) => icon.style.setProperty("fill", "#005ea2"));
      await expect(
        expectHoveredIconsPainted(page, iconControls(page), [0, 1]),
      ).rejects.toThrow(
        /Icon 2 \(settings\) must paint in its text color rgb\(26, 68, 128\), not rgb\(0, 94, 162\)/,
      );
    },
  );

  /**
   * Scenario: the first sizes icon points at a symbol the sprite does not
   * have, so it renders an empty box.
   * Expected: the icon contrast check finds no ink in that box.
   */
  test(
    "[IC-V01] An icon whose symbol is missing fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("sizes");
      await exampleIcons(page)
        .first()
        .locator("use")
        .evaluate((use) =>
          use.setAttribute("href", "/assets/img/sprite.svg#missing-symbol"),
        );
      await expect(expectIconsPainted(page, { count: 9 })).rejects.toThrow(
        /Icon 1 \(missing-symbol\) must paint visible pixels/,
      );
    },
  );

  /**
   * Scenario: the first sizes icon is filled primary (#005ea2) in place of
   * `currentColor`, which forced colors leave as authored.
   * Expected: the forced-colors icon check finds the icon painted in its
   * fixed fill, not its forced text color.
   */
  test(
    "[IC-V02] An icon with a fixed fill fails the forced-colors icon check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openIcon }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIcon("sizes");
      await expectForcedColorsApplied(page);
      await exampleIcons(page)
        .first()
        .evaluate((icon) => icon.style.setProperty("fill", "#005ea2"));
      await expect(
        expectIconsPainted(page, { count: 9, textColor: true }),
      ).rejects.toThrow(
        /Icon 1 \(arrow_forward\) must paint in its text color rgb\(0, 0, 0\), not rgb\(0, 94, 162\)/,
      );
    },
  );

  /**
   * Scenario: the filter field's outline is set to none on focus.
   * Expected: the focus ring check finds no ring on the focused filter field.
   */
  test(
    "[IC-V03] A filter field without a focus ring fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await page.addStyleTag({
        content: "#icon-filter:focus { outline: none !important; }",
      });
      await expect(expectFocusRingsPainted(page)).rejects.toThrow(
        /Focused control must paint a focus ring/,
      );
    },
  );

  /**
   * Scenario: the copy buttons' focus ring is base-lighter (#dfe1e2),
   * close to the white tile around it.
   * Expected: the focus ring contrast check measures it below 3:1 against
   * the first copy button's surroundings.
   */
  test(
    "[IC-V04] A copy button focus ring colored like its surroundings fails the focus ring contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await page.addStyleTag({
        content:
          ".icon-example button:focus { outline-color: #dfe1e2 !important; }",
      });
      await expect(expectFocusRingsContrast(page)).rejects.toThrow(
        /Focus ring contrast with the color (?:inside|outside) button "accessibility_new"/,
      );
    },
  );

  /**
   * Scenario: the first tile's icon name is base-light (#a9aeb1) on white.
   * Expected: the text contrast check measures about 2.2:1, below 4.5:1.
   */
  test(
    "[IC-V05] A pale icon name fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await copyButtons(page)
        .first()
        .locator("span")
        .evaluate((name) => name.style.setProperty("color", "#a9aeb1"));
      await expect(
        expectEachTextContrast(galleryText(page), { minimumCount: 245 }),
      ).rejects.toThrow(
        /"accessibility_new" must contrast at least 4\.5:1 with its background: rgb\(169, 174, 177\) on rgb\(255, 255, 255\)/,
      );
    },
  );

  /**
   * Scenario: a hovered tile's icon name turns primary (#2672de) on the
   * hovered tile's primary-vivid (#0050d8).
   * Expected: the hovered text contrast check measures the first tile's name
   * below 4.5:1.
   */
  test(
    "[IC-V05-hover] An icon name that fades on hover fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await page.addStyleTag({
        content: ".icon-example:hover button span { color: #2672de; }",
      });
      await expect(expectHoveredTextContrast(page)).rejects.toThrow(
        /"accessibility_new" \(hovered\) must contrast at least 4\.5:1/,
      );
    },
  );

  /**
   * Scenario: the filter field's border is base-lighter (#dfe1e2) on white.
   * Expected: the border contrast check measures about 1.3:1, below 3:1.
   */
  test(
    "[IC-V06] A pale filter border fails the border contrast check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await page.addStyleTag({
        content: "#icon-filter { border-color: #dfe1e2 !important; }",
      });
      await expect(expectBorderContrast(filterField(page))).rejects.toThrow(
        /border rgb\(223, 225, 226\) must contrast at least 3:1 with rgb\(255, 255, 255\)/,
      );
    },
  );
});
