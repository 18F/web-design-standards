import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import {
  contrast,
  expectFocusRingContrast,
  expectTextContrast,
  nonTextContrastMinimum,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { capture, expectPaintedFocus, focusCrop } from "#support/pixels.mjs";
import {
  boundaryCrop,
  expectDistinctCheckboxShapes,
  expectPaintedBoundary,
  expectPaintedSymbol,
  indicatorCrop,
  expectShadowBoundaryContrast,
  symbolShape,
  tabToCheckbox,
} from "#components/usa-checkbox/paint.mjs";

const labelAt = (page, index) =>
  page.locator(".usa-checkbox__label").nth(index);

const labelFor = (page, id) => page.locator(`label[for="${id}"]`);

async function symbolShapeAt(page, index) {
  const label = labelAt(page, index);
  const colors = await solidColors(label, "::before");
  const bytes = await capture(page, await indicatorCrop(label));
  return symbolShape(bytes, colors.fill);
}

/**
 * Every theme test opens an indeterminate fixture, whose first three options
 * are checked, mixed and unchecked in that order.
 */
async function expectDistinctStateShapes(page) {
  expectDistinctCheckboxShapes({
    checked: await symbolShapeAt(page, 0),
    mixed: await symbolShapeAt(page, 1),
    unchecked: await symbolShapeAt(page, 2),
  });
}

/** The label and each of its descriptions contrast 4.5:1 in `state`. */
async function expectLabelTextContrast(label, state) {
  for (const text of [
    label,
    ...(await label.locator(".usa-checkbox__label-description").all()),
  ])
    await expectTextContrast(text, { state });
}

/**
 * Legend contrast, then each enabled label and its descriptions in the initial,
 * hover, keyboard-focused, and toggled states.
 */
async function expectTextContrastInEachState(page, themeName) {
  await expectTextContrast(page.locator("legend"), {
    state: `${themeName} legend`,
  });
  const inputs = page.locator(".usa-checkbox__input:not(:disabled)");
  expect(await inputs.count()).toBe(3);
  for (const input of await inputs.all()) {
    const id = await input.getAttribute("id");
    const label = labelFor(page, id);
    await expectLabelTextContrast(label, `${themeName} initial`);
    await label.hover();
    await expectLabelTextContrast(label, `${themeName} hover`);
    await page.mouse.move(0, 0);
    await tabToCheckbox(page, `#${id}`);
    await expectLabelTextContrast(label, `${themeName} focus`);
    await label.click();
    await expectLabelTextContrast(label, `${themeName} toggle`);
  }
}

async function expectSymbolContrast(page, label, colors) {
  expect(contrast(colors.fill, colors.background)).toBeGreaterThanOrEqual(
    nonTextContrastMinimum,
  );
  expectPaintedSymbol(
    await capture(page, await indicatorCrop(label)),
    colors.fill,
  );
}

/**
 * Every option paints a contrasting boundary; the checked and mixed options
 * also paint a contrasting symbol.
 */
async function expectEnabledStateContrast(page) {
  for (const index of [0, 1, 2]) {
    const label = labelAt(page, index);
    const colors = await solidColors(label, "::before");
    await expectShadowBoundaryContrast(page, label, colors.background);
    if (index < 2) await expectSymbolContrast(page, label, colors);
  }
}

async function expectForcedColorSymbols(page) {
  await expectForcedColorsApplied(page);
  for (const index of [0, 1]) {
    const label = labelAt(page, index);
    const colors = await solidColors(label, "::before");
    expectPaintedSymbol(
      await capture(page, await indicatorCrop(label)),
      colors.fill,
    );
  }
}

/**
 * Tabs to each enabled checkbox in the scrollable card composition and expects
 * its focus ring to be painted.
 */
async function expectEachFocusRingPaintedInCard(page) {
  expect(await page.locator(".usa-card__container").count()).toBe(1);
  for (const input of await page
    .locator(".usa-checkbox__input:not(:disabled)")
    .all()) {
    const id = await input.getAttribute("id");
    const label = labelFor(page, id);
    await label.scrollIntoViewIfNeeded();
    await tabToCheckbox(page, `#${id}`);
    const clip = await focusCrop(label);
    const color = await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    );
    const focused = await capture(page, clip);
    // Blurring after keyboard focus preserves the browser's resulting
    // scroll position. Only the focus pixels may change between images.
    await input.evaluate((element) => element.blur());
    expect(await focusCrop(label)).toEqual(clip);
    // Four continuous sides are a project regression check for this
    // USWDS rendering. WCAG 2.4.7 requires visible focus, not this shape.
    expectPaintedFocus(await capture(page, clip), focused, rgb(color));
  }
}

/**
 * Captures the label at `index` unfocused, tabs to its checkbox, and expects
 * the ring to contrast at least 3:1 with the colors bordering it.
 */
async function expectFocusRingContrastAt(page, index) {
  const id = await page
    .locator(".usa-checkbox__input")
    .nth(index)
    .getAttribute("id");
  const label = labelFor(page, id);
  await page.locator("#before-checkbox").focus();
  const clip = await focusCrop(label);
  const before = await capture(page, clip);
  await tabToCheckbox(page, `#${id}`);
  expect(await focusCrop(label)).toEqual(clip);
  const color = await label.evaluate(
    (element) => getComputedStyle(element, "::before").outlineColor,
  );
  expectFocusRingContrast(before, await capture(page, clip), rgb(color));
}

describe("compiled default theme, default variant", () => {
  test("[CB-V12] Unchecked, checked and mixed states have different shapes after discarding color", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "default" });
    expect(await page.locator("body").getAttribute("data-theme")).toBe(
      "default",
    );
    await expectDistinctStateShapes(page);
  });

  test("[CB-V13] The legend, labels and descriptions have at least 4.5:1 contrast in every state", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "default" });
    await expectTextContrastInEachState(page, "compiled default");
  });

  test("[CB-V15] Enabled state boundaries and symbols have at least 3:1 contrast", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "default" });
    await expectEnabledStateContrast(page);
  });

  /**
   * Scenario: emulate forced colors and open the default indeterminate fixture
   * in the compiled default theme.
   * Expected: the checked and mixed options each still paint a visible
   * symbol in their indicator.
   */
  test(
    "[CB-V16] Forced colors keep the checked and mixed symbols painted",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("indeterminate", { theme: "default" });
      await expectForcedColorSymbols(page);
    },
  );

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("indeterminate", { theme: "default", layout: "card" });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openCheckbox("indeterminate", { theme: "default", layout: "card" });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V17] The focus ring on the checked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "default" });
    await expectFocusRingContrastAt(page, 0);
  });

  test("[CB-V17] The focus ring on the unchecked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "default" });
    await expectFocusRingContrastAt(page, 2);
  });

  /**
   * Scenario: take the checked option's symbol shape and use it for both the
   * checked and mixed states.
   * Expected: the color-independent shape check rejects the identical checked
   * and mixed shapes.
   */
  test(
    "[CB-V12] A checkmark in place of the mixed bar fails the color-independent shape check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate");
      const shape = await symbolShapeAt(page, 0);
      expect(() =>
        expectDistinctCheckboxShapes({
          unchecked: { pixels: 0 },
          checked: shape,
          mixed: shape,
        }),
      ).toThrow(/expected \d+ to be less than or equal to 4/);
    },
  );

  /**
   * Scenario: make the example container clip its overflow with no padding, then
   * Tab to the first option.
   * Expected: the focus paint check reports the missing left edge.
   */
  test(
    "[CB-V14] A container that clips the left focus edge fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox();
      await page.addStyleTag({
        content: "#checkbox-example { overflow: hidden; padding: 0; }",
      });
      await page.locator("#before-checkbox").focus();
      await page.keyboard.press("Tab");
      const input = page.getByRole("checkbox").first();
      await expectFocus(page, await input.getAttribute("id"));
      const label = labelAt(page, 0);
      const clip = await focusCrop(label);
      const color = await label.evaluate(
        (element) => getComputedStyle(element, "::before").outlineColor,
      );
      const focused = await capture(page, clip);
      await input.evaluate((element) => element.blur());
      const blurred = await capture(page, clip);
      expect(() => expectPaintedFocus(blurred, focused, rgb(color))).toThrow(
        /left edge/,
      );
    },
  );

  /**
   * Scenario: repaint the focus ring light gray in the compiled default theme,
   * then Tab to the third option.
   * Expected: the ring contrast check reports contrast below 3:1 against the
   * white page.
   */
  test(
    "[CB-V17] A pale focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate", { theme: "default" });
      await page.addStyleTag({
        content: `
          .usa-checkbox__input:focus + .usa-checkbox__label::before {
            outline-color: rgb(200, 200, 200) !important;
          }
        `,
      });
      await expect(expectFocusRingContrastAt(page, 2)).rejects.toThrow(
        /must contrast at least 3:1 with adjacent rgb\(255, 255, 255\)/,
      );
    },
  );
});

describe("compiled default theme, tile variant", () => {
  test("[CB-V12] Unchecked, checked and mixed states have different shapes after discarding color", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "default" });
    expect(await page.locator("body").getAttribute("data-theme")).toBe(
      "default",
    );
    await expectDistinctStateShapes(page);
  });

  test("[CB-V13] The legend, labels and descriptions have at least 4.5:1 contrast in every state", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "default" });
    await expectTextContrastInEachState(page, "compiled default");
  });

  test("[CB-V15] Enabled state boundaries and symbols have at least 3:1 contrast", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "default" });
    await expectEnabledStateContrast(page);
  });

  /**
   * Scenario: emulate forced colors and open the tile indeterminate fixture in
   * the compiled default theme.
   * Expected: the checked and mixed options each still paint a visible
   * symbol in their indicator.
   */
  test(
    "[CB-V16] Forced colors keep the checked and mixed symbols painted",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("indeterminate-tile", { theme: "default" });
      await expectForcedColorSymbols(page);
    },
  );

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("indeterminate-tile", {
      theme: "default",
      layout: "card",
    });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openCheckbox("indeterminate-tile", {
      theme: "default",
      layout: "card",
    });
    await expectEachFocusRingPaintedInCard(page);
  });

  /**
   * Scenario: in the compiled default theme tile fixture, Tab to the checked
   * first option.
   * Expected: its painted focus ring contrasts at least 3:1 with the tinted
   * tile and other colors next to it.
   */
  test(
    "[CB-V17] The focus ring on the checked control has at least 3:1 contrast with adjacent colors",
    { tags: ["CB-TILE-FOCUS-CONTRAST"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate-tile", { theme: "default" });
      await expectFocusRingContrastAt(page, 0);
    },
  );

  test("[CB-V17] The focus ring on the unchecked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "default" });
    await expectFocusRingContrastAt(page, 2);
  });
});

describe("inverse theme, default variant", () => {
  /**
   * Scenario: open the default indeterminate fixture in the inverse green-80
   * theme and capture each indicator's symbol pixels.
   * Expected: the checked, mixed and unchecked options have distinct shapes
   * once color is discarded, so the full checkmark is painted.
   */
  test(
    "[CB-V12] Unchecked, checked and mixed states have different shapes after discarding color",
    { tags: ["CB-INVERSE-GLYPH"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate", { theme: "inverse" });
      expect(await page.locator("body").getAttribute("data-theme")).toBe(
        "inverse",
      );
      await expectDistinctStateShapes(page);
    },
  );

  test("[CB-V13] The legend, labels and descriptions have at least 4.5:1 contrast in every state", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "inverse" });
    await expectTextContrastInEachState(page, "inverse mixin sample green-80");
  });

  test("[CB-V15] Enabled state boundaries and symbols have at least 3:1 contrast", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "inverse" });
    await expectEnabledStateContrast(page);
  });

  /**
   * Scenario: emulate forced colors and open the default indeterminate fixture
   * in the inverse green-80 theme.
   * Expected: the checked and mixed options each still paint a visible
   * symbol in their indicator.
   */
  test(
    "[CB-V16] Forced colors keep the checked and mixed symbols painted",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("indeterminate", { theme: "inverse" });
      await expectForcedColorSymbols(page);
    },
  );

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("indeterminate", { theme: "inverse", layout: "card" });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openCheckbox("indeterminate", { theme: "inverse", layout: "card" });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V17] The focus ring on the checked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "inverse" });
    await expectFocusRingContrastAt(page, 0);
  });

  test("[CB-V17] The focus ring on the unchecked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate", { theme: "inverse" });
    await expectFocusRingContrastAt(page, 2);
  });

  /**
   * Scenario: in the inverse theme, hide the third option's indicator.
   * Expected: the boundary pixel check reports an unpainted edge.
   */
  test(
    "[CB-V15] An unpainted themed boundary fails the boundary pixel check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate", { theme: "inverse" });
      const label = labelAt(page, 2);
      const shadow = await label.evaluate(
        (element) => getComputedStyle(element, "::before").boxShadow,
      );
      const boundary = rgb(shadow.match(/^rgb\([^)]+\)/)[0]);
      await page.addStyleTag({
        content: ".usa-checkbox__label::before { opacity: 0 !important; }",
      });
      const screenshot = await capture(page, await boundaryCrop(label));
      expect(() => expectPaintedBoundary(screenshot, boundary)).toThrow(
        /edge of the checkbox boundary must be painted/,
      );
    },
  );
});

describe("inverse theme, tile variant", () => {
  /**
   * Scenario: open the tile indeterminate fixture in the inverse green-80 theme
   * and capture each indicator's symbol pixels.
   * Expected: the checked, mixed and unchecked options have distinct shapes
   * once color is discarded, so the full checkmark is painted.
   */
  test(
    "[CB-V12] Unchecked, checked and mixed states have different shapes after discarding color",
    { tags: ["CB-INVERSE-GLYPH"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate-tile", { theme: "inverse" });
      expect(await page.locator("body").getAttribute("data-theme")).toBe(
        "inverse",
      );
      await expectDistinctStateShapes(page);
    },
  );

  test("[CB-V13] The legend, labels and descriptions have at least 4.5:1 contrast in every state", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "inverse" });
    await expectTextContrastInEachState(page, "inverse mixin sample green-80");
  });

  test("[CB-V15] Enabled state boundaries and symbols have at least 3:1 contrast", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "inverse" });
    await expectEnabledStateContrast(page);
  });

  /**
   * Scenario: emulate forced colors and open the tile indeterminate fixture in
   * the inverse green-80 theme.
   * Expected: the checked and mixed options each still paint a visible
   * symbol in their indicator.
   */
  test(
    "[CB-V16] Forced colors keep the checked and mixed symbols painted",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("indeterminate-tile", { theme: "inverse" });
      await expectForcedColorSymbols(page);
    },
  );

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("indeterminate-tile", {
      theme: "inverse",
      layout: "card",
    });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V14] Keyboard focus stays painted on all four sides in the scrollable card at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openCheckbox("indeterminate-tile", {
      theme: "inverse",
      layout: "card",
    });
    await expectEachFocusRingPaintedInCard(page);
  });

  test("[CB-V17] The focus ring on the checked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "inverse" });
    await expectFocusRingContrastAt(page, 0);
  });

  test("[CB-V17] The focus ring on the unchecked control has at least 3:1 contrast with adjacent colors", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile", { theme: "inverse" });
    await expectFocusRingContrastAt(page, 2);
  });
});
