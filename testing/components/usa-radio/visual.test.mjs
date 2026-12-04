import { describe } from "vitest";
import { PNG } from "pngjs";
import { test, expect } from "#components/usa-radio/browser.mjs";
import {
  contrast,
  expectDisabledLightnessDifference,
  expectTextContrast,
  nonTextContrastMinimum,
  solidColors,
} from "#support/color.mjs";
import { isFocused } from "#support/focus.mjs";
import { showError } from "#support/forms.mjs";
import { mostFrequent, pixelAt } from "#support/pixels.mjs";
import {
  emptyIndexFor,
  expectCircularBoundary,
  expectCircularFocus,
  expectEmptyUnchecked,
  expectEnabledTextContrast,
  expectFocusPaint,
  expectFocusPaintAfterArrow,
  expectSelectedDotContrast,
  expectSelectedDotShape,
  expectTextContrastWhileHoveringEachLabel,
  indicatorImage,
  selectByClick,
  selectedAndEmpty,
} from "#components/usa-radio/paint.mjs";
import {
  enabledIndices,
  inputAt,
  labelAt,
} from "#components/usa-radio/example.mjs";

/**
 * Paints a selected circle like an empty one.
 */
const missingCenterDot =
  "background-color: Canvas !important; box-shadow: 0 0 0 2px currentColor !important;";

/**
 * Tabs into the group, then presses ArrowDown through the remaining enabled
 * radios, expecting each to paint a circular focus ring.
 */
async function expectFocusRingOnEachEnabledOption(page) {
  await page.locator("#before-radio").focus();
  for (const index of enabledIndices) {
    await expectFocusPaint(page, index, () =>
      page.keyboard.press(index === 0 ? "Tab" : "ArrowDown"),
    );
  }
}

/**
 * Selects each enabled radio and expects 4.5:1 text contrast idle, while each
 * label is hovered and with keyboard focus on the selection.
 */
async function expectTextContrastForEachSelection(page) {
  for (const selectedIndex of enabledIndices) {
    await selectByClick(page, selectedIndex);
    await expectEnabledTextContrast(page);
    await expectTextContrastWhileHoveringEachLabel(page);
    await page.mouse.move(0, 0);
    await page.locator("#before-radio").focus();
    await page.keyboard.press("Tab");
    expect(await isFocused(inputAt(page, selectedIndex))).toBe(true);
    await expectEnabledTextContrast(page);
  }
}

/**
 * Selects each enabled radio and expects circular boundaries on the selected
 * and an empty circle, a selected fill that contrasts 3:1 with the background
 * and a selected dot that contrasts 3:1.
 */
async function expectIndicatorContrastForEachSelection(page) {
  for (const selectedIndex of enabledIndices) {
    await selectByClick(page, selectedIndex);
    const selectedLabel = labelAt(page, selectedIndex);
    const emptyIndex = emptyIndexFor(selectedIndex);
    expect(await inputAt(page, emptyIndex).isChecked()).toBe(false);
    expectCircularBoundary(await indicatorImage(page, selectedLabel));
    expectCircularBoundary(
      await indicatorImage(page, labelAt(page, emptyIndex)),
    );
    const active = await solidColors(selectedLabel, "::before");
    expect(
      contrast(active.fill, (await solidColors(selectedLabel)).background),
      `Selected radio ${selectedIndex + 1} circle fill`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    const { selected, empty } = await selectedAndEmpty(page, selectedIndex);
    expectSelectedDotContrast(selected, empty);
  }
}

/**
 * Selects each enabled radio and expects its dot to keep a distinct circular
 * shape against an empty radio.
 */
async function expectDistinctDotForEachSelection(page) {
  for (const selectedIndex of enabledIndices) {
    await selectByClick(page, selectedIndex);
    await expectEmptyUnchecked(page, selectedIndex);
    const { selected, empty } = await selectedAndEmpty(page, selectedIndex);
    expectSelectedDotShape(selected, empty);
  }
}

/**
 * Seeds each enabled radio as the selection in turn and Tabs into the group.
 * Tab reaches the selected radio, so every radio receives keyboard focus
 * without relying on arrow keys, which an aria-disabled group need not honor.
 */
async function expectFocusRingOnEachSeededOption(page) {
  for (const index of enabledIndices) {
    await inputAt(page, index).evaluate((input) => {
      input.checked = true;
    });
    await page.locator("#before-radio").focus();
    await expectFocusPaint(page, index, () => page.keyboard.press("Tab"));
  }
}

/**
 * Discarding hue, the natively disabled fourth radio differs in lightness from
 * an enabled unselected radio in both its label text and its circle boundary.
 * Geometry, size and text are otherwise identical. This records what
 * distinguishes the states; it is not a claim that lightness alone satisfies
 * use of color.
 */
async function expectDisabledRadioDiffersInLightness(page) {
  const enabled = labelAt(page, 1);
  const disabled = labelAt(page, 3);
  expect(await inputAt(page, 1).isDisabled()).toBe(false);
  expect(await inputAt(page, 1).isChecked()).toBe(false);
  expect(await inputAt(page, 3).isDisabled()).toBe(true);
  // Each surface is compared on its own: both must differ.
  expectDisabledLightnessDifference(
    { text: (await solidColors(enabled)).foreground },
    { text: (await solidColors(disabled)).foreground },
    { description: "Disabled and enabled label text" },
  );
  expectDisabledLightnessDifference(
    { boundary: boundaryColor(await indicatorImage(page, enabled)) },
    { boundary: boundaryColor(await indicatorImage(page, disabled)) },
    { description: "Disabled and enabled circle boundaries" },
  );
}

/**
 * The most frequent pixel on the circle's 2px boundary, one pixel outside the
 * indicator box, across 16 spokes.
 */
function boundaryColor(bytes) {
  const png = PNG.sync.read(bytes);
  const cx = (png.width - 1) / 2;
  const cy = (png.height - 1) / 2;
  const radius = (png.width - 20) / 2 + 1;
  const samples = [];
  for (let spoke = 0; spoke < 16; spoke += 1) {
    const angle = (spoke * Math.PI) / 8;
    samples.push(
      pixelAt(
        png,
        cx + radius * Math.cos(angle),
        cy + radius * Math.sin(angle),
      ),
    );
  }
  return mostFrequent(samples);
}

/**
 * Submits the empty consumer validation form so its error message shows. The
 * example's consumer hint uses the USWDS hint class.
 */
async function showHintAndError(page) {
  await expect(
    page.locator("#radio-hint").getAttribute("class"),
  ).resolves.toContain("usa-hint");
  await showError(page, "radio");
}

describe("default variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each enabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectFocusRingOnEachEnabledOption(page);
  });

  test("[RB-V02] The legend, enabled labels and descriptions have at least 4.5:1 contrast", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectTextContrastForEachSelection(page);
  });

  test("[RB-V03] Radio boundaries and the selected dot have at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectIndicatorContrastForEachSelection(page);
  });

  test("[RB-V04] Each selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectDistinctDotForEachSelection(page);
  });

  test("[RB-V10] A disabled radio differs from an enabled radio in lightness", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectDisabledRadioDiffersInLightness(page);
  });

  /**
   * Scenario: remove the focus ring, then Tab to the first radio.
   * Expected: the circular focus check rejects the unchanged indicator.
   */
  test(
    "[RB-V01] A suppressed focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio();
      const label = labelAt(page, 0);
      await page.addStyleTag({
        content:
          ".usa-radio__input:focus + .usa-radio__label::before { outline: none !important; }",
      });
      await page.locator("#before-radio").focus();
      const before = await indicatorImage(page, label);
      await page.keyboard.press("Tab");
      const after = await indicatorImage(page, label);
      expect(() => expectCircularFocus(before, after, [36, 145, 255])).toThrow(
        "Keyboard focus must paint a circular ring",
      );
    },
  );

  /**
   * Scenario: remove the focus ring from the third radio only, Tab into the
   * group and arrow to it.
   * Expected: the focus paint check reports the missing ring.
   */
  test(
    "[RB-V01] A later radio without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content:
          "#historical-washington:focus + .usa-radio__label::before { outline: none !important; }",
      });
      await page.locator("#before-radio").focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("ArrowDown");
      expect(await inputAt(page, 1).isChecked()).toBe(true);
      await expect(
        expectFocusPaint(page, 2, () => page.keyboard.press("ArrowDown")),
      ).rejects.toThrow(/Focused radio outline (width|style)/);
    },
  );

  /**
   * Scenario: remove the circle's box shadow and outline.
   * Expected: the boundary paint check rejects the second circle.
   */
  test(
    "[RB-V03] A radio without a boundary fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio();
      await page.addStyleTag({
        content:
          ".usa-radio__label::before { box-shadow: none !important; outline: none !important; }",
      });
      const image = await indicatorImage(page, labelAt(page, 1));
      expect(() => expectCircularBoundary(image)).toThrow();
    },
  );

  /**
   * Scenario: remove the circle's border radius.
   * Expected: the boundary paint check reports the lost circular geometry.
   */
  test(
    "[RB-V03] A square boundary fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio();
      await page.addStyleTag({
        content: ".usa-radio__label::before { border-radius: 0 !important; }",
      });
      const image = await indicatorImage(page, labelAt(page, 1));
      expect(() => expectCircularBoundary(image)).toThrow(
        "circular radial geometry",
      );
    },
  );

  /**
   * Scenario: paint the third radio's selected dot light gray, then select it.
   * Expected: the dot keeps its shape, but the selected dot check reports its
   * contrast.
   */
  test(
    "[RB-V03] A low-contrast dot on a later radio fails the selected dot check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content:
          "#historical-washington:checked + .usa-radio__label::before { background-color: rgb(220,220,220) !important; box-shadow: inset 0 0 0 2px white, 0 0 0 2px black !important; }",
      });
      await labelAt(page, 2).click();
      await page.locator("#before-radio").focus();
      expect(await inputAt(page, 2).isChecked()).toBe(true);
      const { selected, empty } = await selectedAndEmpty(page, 2);
      expect(() => expectSelectedDotShape(selected, empty)).not.toThrow();
      expect(() => expectSelectedDotContrast(selected, empty)).toThrow(
        "Active selected radio center contrast",
      );
    },
  );

  /**
   * Scenario: paint every selected circle like an empty one.
   * Expected: the selected dot check reports that the centers do not differ.
   */
  test(
    "[RB-V04] A radio without a center dot fails the selected dot check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio();
      await page.addStyleTag({
        content: `.usa-radio__input:checked + .usa-radio__label::before { ${missingCenterDot} }`,
      });
      const { selected, empty } = await selectedAndEmpty(page);
      expect(() => expectSelectedDotShape(selected, empty)).toThrow(
        "Selected radio center must differ",
      );
    },
  );

  /**
   * Scenario: paint the third radio's selected circle like an empty one, then
   * select it.
   * Expected: the selected dot check reports that the centers do not differ.
   */
  test(
    "[RB-V04] A later radio without a center dot fails the selected dot check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content: `#historical-washington:checked + .usa-radio__label::before { ${missingCenterDot} }`,
      });
      await labelAt(page, 2).click();
      await page.locator("#before-radio").focus();
      expect(await inputAt(page, 2).isChecked()).toBe(true);
      const { selected, empty } = await selectedAndEmpty(page, 2);
      expect(() => expectSelectedDotShape(selected, empty)).toThrow(
        "Selected radio center must differ",
      );
    },
  );

  /**
   * Scenario: paint the selected and empty centers in different hues of equal
   * grayscale value.
   * Expected: the selected dot check finds no shape once color is discarded.
   */
  test(
    "[RB-V04] A dot that differs only in hue fails the selected dot check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content: `
    .usa-radio__label::before {background-color:rgb(0,76,0)!important;box-shadow:0 0 0 2px black!important;}
    .usa-radio__input:checked + .usa-radio__label::before {background-color:rgb(255,0,0)!important;box-shadow:0 0 0 2px black,inset 0 0 0 2px rgb(0,76,0)!important;}
  `,
      });
      const { selected, empty } = await selectedAndEmpty(page);
      expect(() => expectSelectedDotShape(selected, empty)).toThrow();
    },
  );

  /**
   * Scenario: paint the disabled label and circle boundary like the enabled
   * ones.
   * Expected: the lightness check reports the label text.
   */
  test(
    "[RB-V10] A disabled option styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content:
          ".usa-radio__input:disabled + .usa-radio__label { color: rgb(27,27,27) !important; } .usa-radio__input:disabled + .usa-radio__label::before { box-shadow: 0 0 0 2px rgb(27,27,27) !important; }",
      });
      await expect(expectDisabledRadioDiffersInLightness(page)).rejects.toThrow(
        "Disabled and enabled label text must differ in lightness",
      );
    },
  );
});

describe("tile variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each enabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectFocusRingOnEachEnabledOption(page);
  });

  test("[RB-V02] The legend, enabled labels and descriptions have at least 4.5:1 contrast", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectTextContrastForEachSelection(page);
  });

  test("[RB-V03] Radio boundaries and the selected dot have at least 3:1 contrast with adjacent colors", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectIndicatorContrastForEachSelection(page);
  });

  test("[RB-V04] Each selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectDistinctDotForEachSelection(page);
  });

  test("[RB-V10] A disabled radio differs from an enabled radio in lightness", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectDisabledRadioDiffersInLightness(page);
  });
});

describe("disabled variant", () => {
  test("[RB-V04-disabled] A disabled selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    expect(await inputAt(page, 0).isChecked()).toBe(true);
    const { selected, empty } = await selectedAndEmpty(page);
    expectSelectedDotShape(selected, empty);
  });
});

describe("disabled tile variant", () => {
  test("[RB-V04-disabled] A disabled selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    expect(await inputAt(page, 0).isChecked()).toBe(true);
    const { selected, empty } = await selectedAndEmpty(page);
    expectSelectedDotShape(selected, empty);
  });
});

describe("aria-disabled variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each aria-disabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectFocusRingOnEachSeededOption(page);
  });

  test("[RB-V04-disabled] A disabled selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    expect(await inputAt(page, 0).isChecked()).toBe(true);
    const { selected, empty } = await selectedAndEmpty(page);
    expectSelectedDotShape(selected, empty);
  });

  test("[RB-V01-disabled] ArrowRight leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectFocusPaintAfterArrow(page, "ArrowRight");
  });

  test("[RB-V01-disabled] ArrowDown leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectFocusPaintAfterArrow(page, "ArrowDown");
  });

  test("[RB-V01-disabled] ArrowLeft leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectFocusPaintAfterArrow(page, "ArrowLeft");
  });

  test("[RB-V01-disabled] ArrowUp leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await expectFocusPaintAfterArrow(page, "ArrowUp");
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each aria-disabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectFocusRingOnEachSeededOption(page);
  });

  test("[RB-V04-disabled] A disabled selected radio shows a distinct circular dot", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    expect(await inputAt(page, 0).isChecked()).toBe(true);
    const { selected, empty } = await selectedAndEmpty(page);
    expectSelectedDotShape(selected, empty);
  });

  test("[RB-V01-disabled] ArrowRight leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectFocusPaintAfterArrow(page, "ArrowRight");
  });

  test("[RB-V01-disabled] ArrowDown leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectFocusPaintAfterArrow(page, "ArrowDown");
  });

  test("[RB-V01-disabled] ArrowLeft leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectFocusPaintAfterArrow(page, "ArrowLeft");
  });

  test("[RB-V01-disabled] ArrowUp leaves a focus ring on the resulting radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await expectFocusPaintAfterArrow(page, "ArrowUp");
  });
});

describe("unselected variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each enabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    await expectFocusRingOnEachEnabledOption(page);
  });
});

describe("unselected tile variant", () => {
  test("[RB-V01] Keyboard focus paints a ring on each enabled radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    await expectFocusRingOnEachEnabledOption(page);
  });
});

describe("consumer validation example", () => {
  test("[RB-V08] The hint has at least 4.5:1 contrast with its background", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation", { theme: "default" });
    await showHintAndError(page);
    await expectTextContrast(page.locator("#radio-hint"));
  });

  test("[RB-V08] The error message has at least 4.5:1 contrast with its background", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation", { theme: "default" });
    await showHintAndError(page);
    await expectTextContrast(page.locator("#radio-error"));
  });

  /**
   * Scenario: submit the form empty, then color the hint like its background.
   * Expected: the text contrast check reports the hint below 4.5:1.
   */
  test(
    "[RB-V08] A hint colored like its background fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("validation", { theme: "default" });
      await showHintAndError(page);
      await page.addStyleTag({
        content: "#radio-hint { color: rgb(250,250,250) !important; }",
      });
      await expect(
        expectTextContrast(page.locator("#radio-hint")),
      ).rejects.toThrow(
        /"Choose one historical figure[^"]*" must contrast at least 4\.5:1/,
      );
    },
  );
});

describe("consumer validation example, inverse theme", () => {
  /**
   * Scenario: submit the consumer validation form empty inside the inverse
   * green-80 container so its hint and error message show.
   * Expected: the hint text contrasts at least 4.5:1 with its background.
   */
  test(
    "[RB-V08] The hint has at least 4.5:1 contrast with its background",
    { tags: ["RB-INVERSE-HINT-CONTRAST"] },
    async ({ page, openRadio }) => {
      await openRadio("validation", { theme: "inverse" });
      await showHintAndError(page);
      await expectTextContrast(page.locator("#radio-hint"));
    },
  );

  /**
   * Scenario: submit the consumer validation form empty inside the inverse
   * green-80 container so its hint and error message show.
   * Expected: the error message text contrasts at least 4.5:1 with its
   * background.
   */
  test(
    "[RB-V08] The error message has at least 4.5:1 contrast with its background",
    { tags: ["RB-INVERSE-ERROR-CONTRAST"] },
    async ({ page, openRadio }) => {
      await openRadio("validation", { theme: "inverse" });
      await showHintAndError(page);
      await expectTextContrast(page.locator("#radio-error"));
    },
  );
});
