import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { rgb, solidColors } from "#support/color.mjs";
import { capture } from "#support/pixels.mjs";
import {
  emptyIndexFor,
  expectCircularBoundary,
  expectCircularFocusRingContrast,
  expectEnabledTextContrast,
  expectFocusPaint,
  expectSelectedDotContrast,
  expectTextContrastWhileHoveringEachLabel,
  focusRingCrop,
  indicatorImage,
  selectByClick,
  selectedAndEmpty,
} from "#components/usa-radio/paint.mjs";
import {
  enabledIndices,
  inputAt,
  labelAt,
} from "#components/usa-radio/example.mjs";

const focusedIndex = (page) =>
  page
    .locator('input[type="radio"]')
    .evaluateAll((inputs) => inputs.indexOf(document.activeElement));

/**
 * Expects keyboard focus on radio `index` and its painted focus ring to
 * contrast 3:1 with the colors just inside and just outside it.
 */
async function expectFocusedRingContrast(page, index) {
  expect(await focusedIndex(page), "Keyboard focus reaches the radio").toBe(
    index,
  );
  const label = labelAt(page, index);
  const ring = rgb(
    await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    ),
  );
  expectCircularFocusRingContrast(
    await capture(page, await focusRingCrop(label)),
    ring,
  );
}

/**
 * Clicks each enabled radio, moves the pointer away and Tabs back onto the
 * selected radio before measuring its ring.
 */
async function expectSelectedFocusRingContrast(page) {
  for (const index of enabledIndices) {
    await labelAt(page, index).click();
    expect(await inputAt(page, index).isChecked()).toBe(true);
    await page.mouse.move(0, 0);
    await page.locator("#before-radio").focus();
    await page.keyboard.press("Tab");
    await expectFocusedRingContrast(page, index);
  }
}

/**
 * Tabs and Shift+Tabs into a group with no selection. Backward entry lands on
 * the first or last enabled radio depending on the browser; the ring is
 * measured on whichever receives focus.
 */
async function expectUnselectedFocusRingContrast(page) {
  expect(await page.locator('input[type="radio"]:checked').count()).toBe(0);
  await page.locator("#before-radio").focus();
  await page.keyboard.press("Tab");
  await expectFocusedRingContrast(page, 0);
  await page.locator("#after-radio").focus();
  await page.keyboard.press("Shift+Tab");
  const index = await focusedIndex(page);
  expect(enabledIndices).toContain(index);
  expect(await inputAt(page, index).isChecked()).toBe(false);
  await expectFocusedRingContrast(page, index);
}

/**
 * Selects each enabled radio and expects 4.5:1 text contrast idle, hovered and
 * focused, a painted focus ring, circular boundaries on the selected and an
 * empty circle and a selected dot that contrasts 3:1.
 */
async function expectInversePaletteForEachSelection(page) {
  for (const selectedIndex of enabledIndices) {
    await selectByClick(page, selectedIndex);
    await expectEnabledTextContrast(page);
    await expectTextContrastWhileHoveringEachLabel(page);
    await page.mouse.move(0, 0);
    await page.locator("#before-radio").focus();
    await expectFocusPaint(page, selectedIndex, () =>
      page.keyboard.press("Tab"),
    );
    await expectEnabledTextContrast(page);
    await page.locator("#before-radio").focus();
    const emptyIndex = emptyIndexFor(selectedIndex);
    expect(await inputAt(page, emptyIndex).isChecked()).toBe(false);
    expectCircularBoundary(
      await indicatorImage(page, labelAt(page, selectedIndex)),
    );
    expectCircularBoundary(
      await indicatorImage(page, labelAt(page, emptyIndex)),
    );
    const { selected, empty } = await selectedAndEmpty(page, selectedIndex);
    expectSelectedDotContrast(selected, empty);
  }
}

describe("compiled default theme, default variant", () => {
  test("[RB-V07] The focus ring on the selected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default", { theme: "default" });
    await expectSelectedFocusRingContrast(page);
  });

  test("[RB-V07] The focus ring on the unselected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected", { theme: "default" });
    await expectUnselectedFocusRingContrast(page);
  });

  /**
   * Scenario: in the unselected group, repaint the focus ring light gray, then
   * Tab to the first radio.
   * Expected: the ring contrast check reports low contrast with the color
   * inside the ring.
   */
  test(
    "[RB-V07] A pale focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("unselected", { theme: "default" });
      await page.addStyleTag({
        content:
          ".usa-radio__input:focus + .usa-radio__label::before { outline-color: rgb(200,200,200) !important; }",
      });
      await page.locator("#before-radio").focus();
      await page.keyboard.press("Tab");
      await expect(expectFocusedRingContrast(page, 0)).rejects.toThrow(
        "Focus ring contrast with the color inside it",
      );
    },
  );

  /**
   * Scenario: in the unselected group, remove the focus ring, then Tab to
   * the first radio.
   * Expected: the ring contrast check reports that focus paints no outline
   * color.
   */
  test(
    "[RB-V07] A missing focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("unselected", { theme: "default" });
      await page.addStyleTag({
        content:
          ".usa-radio__input:focus + .usa-radio__label::before { outline-style: none !important; }",
      });
      await page.locator("#before-radio").focus();
      await page.keyboard.press("Tab");
      await expect(expectFocusedRingContrast(page, 0)).rejects.toThrow(
        "Keyboard focus must paint the outline color",
      );
    },
  );
});

describe("compiled default theme, tile variant", () => {
  /**
   * Scenario: in the compiled default theme tile group, click each enabled
   * option, then Tab back onto the selected radio.
   * Expected: each painted focus ring contrasts at least 3:1 with the tinted
   * tile pixels just inside and outside it.
   */
  test(
    "[RB-V07] The focus ring on the selected radio has at least 3:1 contrast with adjacent colors",
    { tags: ["RB-TILE-FOCUS-CONTRAST"] },
    async ({ page, openRadio }) => {
      await openRadio("tile", { theme: "default" });
      await expectSelectedFocusRingContrast(page);
    },
  );

  test("[RB-V07] The focus ring on the unselected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile", { theme: "default" });
    await expectUnselectedFocusRingContrast(page);
  });
});

describe("inverse theme, default variant", () => {
  test("[RB-V06] Text, indicators and focus stay readable in the inverse palette for each selection", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default", { theme: "inverse" });
    await expectInversePaletteForEachSelection(page);
  });

  test("[RB-V07] The focus ring on the selected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default", { theme: "inverse" });
    await expectSelectedFocusRingContrast(page);
  });

  test("[RB-V07] The focus ring on the unselected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected", { theme: "inverse" });
    await expectUnselectedFocusRingContrast(page);
  });
});

describe("inverse theme, tile variant", () => {
  test("[RB-V06] Text, indicators and focus stay readable in the inverse palette for each selection", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile", { theme: "inverse" });
    await expectInversePaletteForEachSelection(page);
  });

  test("[RB-V07] The focus ring on the selected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile", { theme: "inverse" });
    await expectSelectedFocusRingContrast(page);
  });

  test("[RB-V07] The focus ring on the unselected radio has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile", { theme: "inverse" });
    await expectUnselectedFocusRingContrast(page);
  });

  /**
   * Scenario: in the inverse tile group, color the tile description like its
   * background.
   * Expected: the text contrast check reports the description below 4.5:1.
   */
  test(
    "[RB-V06] A pale tile description fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("tile", { theme: "inverse" });
      const description = labelAt(page, 1).locator(
        ".usa-checkbox__label-description",
      );
      expect(await description.count()).toBe(1);
      await expectEnabledTextContrast(page);
      const background = (await solidColors(description)).background.map(
        Math.round,
      );
      await page.addStyleTag({
        content: `body[data-theme="inverse"] #radio-example .usa-checkbox__label-description { color: rgb(${background.join(",")}) !important; }`,
      });
      await expect(expectEnabledTextContrast(page)).rejects.toThrow(
        /"This is optional text[^"]*" must contrast at least 4\.5:1/,
      );
    },
  );
});
