import { describe } from "vitest";
import { test, expect } from "#components/usa-memorable-date/browser.mjs";
import {
  composite,
  expectDisabledLightnessDifference,
  expectTabPaintsFieldRing,
  expectTextContrast,
  expectValuePainted,
  paintedBorder,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  borderCrop,
  borderThickness,
  capture,
  expectPaintedBorder,
} from "#support/pixels.mjs";
import {
  before,
  day,
  fields,
  fillDate,
  groupHintId,
  month,
  tabToField,
  textFields,
} from "#components/usa-memorable-date/date.mjs";
import {
  expectAllBoundaryAndRingContrast,
  expectMonthShownWhileFocused,
  previousStop,
} from "#components/usa-memorable-date/paint.mjs";

/** Tab from the stop before `field` paints a complete ring around it. */
const expectFocusRing = (page, field) =>
  expectTabPaintsFieldRing(page, field, { previous: previousStop(field) });

const expectAllFocusRings = async (page) => {
  for (const field of fields) await expectFocusRing(page, field);
};

/**
 * The field's own fill composited over the page. solidColors rejects the
 * month select, which paints its arrow as a background image, so the fill is
 * read from the computed background color over the form group instead.
 */
async function fillColor(locator) {
  const { background } = await solidColors(locator.locator(".."));
  return composite(
    rgb(
      await locator.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    ),
    background,
  );
}

/** The selected month's text and the select's fill, for expectTextContrast. */
const monthTextColors = async (page) => {
  const select = page.locator(`#${month.id}`);
  const fill = await fillColor(select);
  return {
    foreground: composite(
      rgb(await select.evaluate((element) => getComputedStyle(element).color)),
      fill,
    ),
    background: fill,
  };
};

/**
 * With a date filled in, the legend, the visible group hint, each label and
 * each field's value contrast at least 4.5:1 with their backgrounds.
 */
async function expectAllTextContrast(page) {
  await fillDate(page);
  for (const locator of [
    page.locator(".usa-legend"),
    page.locator(`#${groupHintId}`),
    ...fields.map((field) => page.locator(`label[for="${field.id}"]`)),
    ...textFields.map((field) => page.locator(`#${field.id}`)),
  ])
    await expectTextContrast(locator, { state: "filled in" });
  await expectTextContrast(page.locator(`#${month.id}`), {
    state: "filled in",
    colors: await monthTextColors(page),
  });
}

/**
 * A disabled field must differ from an enabled one by at least 3:1 in
 * lightness in its fill or its border, measured with relative luminance, which
 * ignores hue. USWDS changes only the fill to gray and the cursor.
 */
async function expectDisabledFieldsDifferInLightness(page, openMemorableDate) {
  const surfaces = async () => {
    const all = {};
    for (const field of fields) {
      const element = page.locator(`#${field.id}`);
      all[field.id] = {
        fill: await fillColor(element),
        border: (await paintedBorder(page, element)).color,
      };
    }
    return all;
  };
  await openMemorableDate();
  const enabled = await surfaces();
  await openMemorableDate("disabled");
  const disabled = await surfaces();
  for (const field of fields) {
    expect(await page.locator(`#${field.id}`).isDisabled()).toBe(true);
    expectDisabledLightnessDifference(enabled[field.id], disabled[field.id], {
      description: `Disabled and enabled ${field.label.toLowerCase()} fields`,
    });
  }
}

/**
 * In the consumer sticky header example, Tab brings the month into view below
 * the header, and the header covers none of it.
 */
async function expectFocusedFieldClearOfStickyHeader(page) {
  await page.locator(`#${before}`).focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, month.id);
  await expectClearOfStickyHeader(page.locator(`#${month.id}`));
}

/**
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors.
 */
const invisibleRing = `
  .usa-memorable-date .usa-input, .usa-memorable-date .usa-select { forced-color-adjust: none !important; }
  .usa-memorable-date :focus { outline-color: rgb(255, 255, 255) !important; }
`;

/** Styles disabled fields with the enabled white fill, or `fill`. */
const styleDisabledFill = (page, fill) =>
  page.addInitScript((color) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = `.usa-memorable-date :disabled { background-color: ${color} !important; }`;
      document.head.append(style);
    });
  }, fill);

describe("default variant", () => {
  test("[MM-V01] Keyboard focus paints a ring around each field", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectAllFocusRings(page);
  });

  test("[MM-V03] The legend, hint, labels and entered values have at least 4.5:1 contrast", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectAllTextContrast(page);
  });

  test("[MM-V04] Each field border and focus ring has at least 3:1 contrast", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectAllBoundaryAndRingContrast(page);
  });

  /**
   * Scenario: emulate forced colors, then read the day and year fields'
   * painted borders and Tab to each.
   * Expected: every border and focus ring contrasts at least 3:1 with the
   * page.
   */
  test(
    "[MM-V06] Forced colors paint the day and year borders and focus rings with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openMemorableDate }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openMemorableDate();
      await expectForcedColorsApplied(page);
      await expectAllBoundaryAndRingContrast(page, textFields);
    },
  );

  /**
   * Scenario: emulate forced colors, read the month's painted border, Tab to
   * it and type "dec".
   * Expected: the border and the focus ring contrast at least 3:1 with the
   * page, and the focused select paints "December" with at least 4.5:1
   * contrast against its fill.
   */
  test(
    "[MM-V08] Forced colors keep the month border, focus ring and focused value visible",
    { tags: ["WEBKIT-FORCED-COLORS", "SL-FOCUS-HIDDEN-FORCED-COLORS"] },
    async ({ page, openMemorableDate }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openMemorableDate();
      await expectForcedColorsApplied(page);
      await expectMonthShownWhileFocused(page);
    },
  );
});

describe("disabled variant", () => {
  /**
   * Scenario: read each field's fill and painted border color in the default
   * story, then in the disabled story.
   * Expected: each disabled fill or border differs from the enabled one by at
   * least 3:1 in lightness, so the unavailable state does not rest on hue.
   */
  test(
    "[MM-V05] Disabled fields differ from enabled ones by at least 3:1 in lightness",
    { tags: ["MM-DISABLED-COLOR-ONLY"] },
    async ({ page, openMemorableDate }) => {
      await expectDisabledFieldsDifferInLightness(page, openMemorableDate);
    },
  );
});

describe("aria-disabled variant", () => {
  test("[MM-V02] Keyboard focus paints a ring around each aria-disabled field", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate("aria-disabled");
    await expectAllFocusRings(page);
  });
});

describe("consumer sticky header example", () => {
  test("[MM-V07] The focused month stays visible below the sticky header", async ({
    page,
    openMemorableDate,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openMemorableDate("default", { layout: "sticky" });
    await expectFocusedFieldClearOfStickyHeader(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the focused day field's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[MM-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page.addStyleTag({
        content: `#${day.id}:focus { outline-color: transparent !important; }`,
      });
      await expect(expectAllFocusRings(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the aria-disabled fields' focus ring is painted in the page
   * background color.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[MM-V02] A background-colored ring on aria-disabled fields fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectAllFocusRings(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the field labels are colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the month label.
   */
  test(
    "[MM-V03] Light gray label text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page.addStyleTag({
        content:
          ".usa-memorable-date .usa-label { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectAllTextContrast(page)).rejects.toThrow(
        /"Month" \(filled in\) must contrast/,
      );
    },
  );

  /**
   * Scenario: the selected month's text is colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects "December".
   */
  test(
    "[MM-V03] A light gray month value fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page.addStyleTag({
        content: `#${month.id} { color: rgb(170, 170, 170) !important; }`,
      });
      await expect(expectAllTextContrast(page)).rejects.toThrow(
        /\(filled in\) must contrast at least 4\.5:1 with its background: rgb\(170, 170, 170\)/,
      );
    },
  );

  /**
   * Scenario: the field borders are made transparent.
   * Expected: no side of the day field border paints its color, and the
   * boundary paint check rejects the border.
   */
  test(
    "[MM-V04] An unpainted field border fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      const element = page.locator(`#${day.id}`);
      const { color } = await paintedBorder(page, element);
      await page.addStyleTag({
        content: `#${day.id} { border-color: transparent !important; }`,
      });
      const screenshot = await capture(page, await borderCrop(element));
      expect(borderThickness(screenshot, color)).toEqual({
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      });
      expect(() => expectPaintedBorder(screenshot, color, 1)).toThrow(
        /Each side of the field border must paint 1px/,
      );
    },
  );

  /**
   * Scenario: disabled fields get the enabled white fill.
   * Expected: the lightness check rejects the disabled month.
   */
  test(
    "[MM-V05] A disabled field styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await styleDisabledFill(page, "rgb(255, 255, 255)");
      await expect(
        expectDisabledFieldsDifferInLightness(page, openMemorableDate),
      ).rejects.toThrow(
        "Disabled and enabled month fields must differ in lightness",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the day field's focus ring in
   * the page background color with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[MM-V06] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openMemorableDate }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openMemorableDate();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectFocusRing(page, day)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the month's text in its white
   * fill with `forced-color-adjust: none`.
   * Expected: the value paint check rejects the focused month, which paints
   * no text.
   */
  test(
    "[MM-V08] A month value colored like its fill in forced colors fails the value paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openMemorableDate }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openMemorableDate();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: `#${month.id} { forced-color-adjust: none !important; color: rgb(255, 255, 255) !important; background-color: rgb(255, 255, 255) !important; text-shadow: none !important; }`,
      });
      await tabToField(page, month);
      await page.keyboard.type(month.keys);
      await expect(
        expectValuePainted(page, page.locator(`#${month.id}`)),
      ).rejects.toThrow("The value must paint pixels with at least 4.5:1");
    },
  );

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the fields below it.
   * Expected: the sticky header check rejects the covered month.
   */
  test(
    "[MM-V07] A header tall enough to cover the month fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await page.setViewportSize(stickyViewport);
      await openMemorableDate("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(expectFocusedFieldClearOfStickyHeader(page)).rejects.toThrow(
        `${month.id} must be visible and not covered by the sticky header`,
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: disabled fields get a dark gray rgb(117, 117, 117) fill.
   * Expected: the lightness check accepts a fill 4.6:1 away from the enabled
   * white, so its rejection of the shipped fill is not a measuring fault.
   */
  test(
    "[MM-V05] A disabled field with a dark gray fill passes the lightness check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await styleDisabledFill(page, "rgb(117, 117, 117)");
      await expectDisabledFieldsDifferInLightness(page, openMemorableDate);
    },
  );
});
