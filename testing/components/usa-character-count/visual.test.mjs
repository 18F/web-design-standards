import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import {
  expectDisabledLightnessDifference,
  expectTextContrast,
  paintedBorder,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  borderCrop,
  borderThickness,
  capture,
  expectPaintedBorder,
} from "#support/pixels.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  input,
  textarea,
  typeCount,
  typeOverLimit,
  typeUnderLimit,
} from "#components/usa-character-count/count.mjs";
import {
  expectBoundaryAndRingContrast,
  expectOverLimitNotColorAlone,
  expectTabPaintsFocusRing,
  fieldLocator,
  textParts,
} from "#components/usa-character-count/paint.mjs";

async function expectAllTextContrast(page, state) {
  for (const field of [input, textarea])
    for (const part of textParts(page, field))
      await expectTextContrast(part, { state });
}

/**
 * In the consumer sticky header example, Tab brings each field into view below
 * the header. A tall textarea may extend past the bottom of the viewport, but
 * its top edge is on screen and the header covers none of it.
 */
async function expectFocusedFieldsClearOfStickyHeader(page) {
  await page.locator("#before-character-count").focus();
  for (const field of [input, textarea]) {
    await page.keyboard.press("Tab");
    await expectFocus(page, field.id);
    await expectClearOfStickyHeader(page.locator(`#${field.id}`), {
      hit: "top",
      tall: true,
    });
  }
}

/**
 * A disabled field must differ from an enabled one by at least 3:1 in
 * lightness in its fill or its border, measured with relative luminance, which
 * ignores hue. USWDS changes only the fill to gray and the cursor.
 */
async function expectDisabledFieldDiffersInLightness(page, openCharacterCount) {
  const surfaces = async () => {
    const element = fieldLocator(page, input);
    return {
      fill: (await solidColors(element)).fill,
      border: (await paintedBorder(page, element)).color,
    };
  };
  await openCharacterCount();
  const enabled = await surfaces();
  await openCharacterCount("disabled");
  expect(await fieldLocator(page, input).isDisabled()).toBe(true);
  const disabled = await surfaces();
  expectDisabledLightnessDifference(enabled, disabled, {
    description: "Disabled and enabled fields",
  });
}

/**
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors.
 */
const invisibleRing = `
  .usa-character-count__field { forced-color-adjust: none !important; }
  .usa-character-count__field:focus { outline-color: rgb(255, 255, 255) !important; }
`;

describe("default variant", () => {
  test("[CC-V01] Keyboard focus paints a ring around the input", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTabPaintsFocusRing(page, input);
  });

  test("[CC-V01] Keyboard focus paints a ring around the textarea", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTabPaintsFocusRing(page, textarea);
  });

  /**
   * Scenario: the focused field's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[CC-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content:
          ".usa-character-count__field:focus { outline-color: transparent !important; }",
      });
      await expect(expectTabPaintsFocusRing(page, input)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  test("[CC-V02] Keyboard focus paints a ring around the input over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, input.limit + 2);
    await expectTabPaintsFocusRing(page, input);
  });

  test("[CC-V02] Keyboard focus paints a ring around the textarea over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, textarea, textarea.limit + 2);
    await expectTabPaintsFocusRing(page, textarea);
  });

  test("[CC-V04] The label, hint, typed text and count have at least 4.5:1 contrast under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeUnderLimit(page);
    await expectAllTextContrast(page, "under the limit");
  });

  /**
   * Scenario: the painted counts are colored rgb(170, 170, 170) under the
   * limit.
   * Expected: the text contrast check rejects the count.
   */
  test(
    "[CC-V04] A light gray count fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content:
          ".usa-character-count__status { color: rgb(170, 170, 170) !important; }",
      });
      await expect(
        expectAllTextContrast(page, "under the limit"),
      ).rejects.toThrow(
        /characters allowed" \(under the limit\) must contrast/,
      );
    },
  );

  test("[CC-V05] The label, hint, typed text and red count have at least 4.5:1 contrast over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeOverLimit(page);
    await expectAllTextContrast(page, "over the limit");
  });

  /**
   * Scenario: the over-limit count is colored rgb(255, 140, 140) and the input
   * is typed past its limit.
   * Expected: the text contrast check rejects the over-limit count.
   */
  test(
    "[CC-V05] A light red over-limit count fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content:
          ".usa-character-count__status--invalid { color: rgb(255, 140, 140) !important; }",
      });
      await typeCount(page, input, input.limit + 2);
      await expect(
        expectAllTextContrast(page, "over the limit"),
      ).rejects.toThrow(
        /characters over limit" \(over the limit\) must contrast/,
      );
    },
  );

  test("[CC-V06] The input border and focus ring have at least 3:1 contrast under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectBoundaryAndRingContrast(page, input);
  });

  test("[CC-V06] The textarea border and focus ring have at least 3:1 contrast under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectBoundaryAndRingContrast(page, textarea);
  });

  test("[CC-V06] The input error border and focus ring have at least 3:1 contrast over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, input.limit + 2);
    await expectBoundaryAndRingContrast(page, input);
  });

  test("[CC-V06] The textarea error border and focus ring have at least 3:1 contrast over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, textarea, textarea.limit + 2);
    await expectBoundaryAndRingContrast(page, textarea);
  });

  /**
   * Scenario: the field borders are made transparent.
   * Expected: no side of the input border paints its color, and the boundary
   * paint check rejects the border.
   */
  test(
    "[CC-V06] An unpainted field border fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      const element = fieldLocator(page, input);
      const { color } = await paintedBorder(page, element);
      await page.addStyleTag({
        content:
          ".usa-character-count__field { border-color: transparent !important; }",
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

  test("[CC-V07] Going over the input's limit changes its words, weight and border width, not only color", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectOverLimitNotColorAlone(page, input);
  });

  test("[CC-V07] Going over the textarea's limit changes its words, weight and border width, not only color", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectOverLimitNotColorAlone(page, textarea);
  });

  /**
   * Scenario: the over-limit label and count keep normal weight and the error
   * border keeps 1px, so only color changes.
   * Expected: the not-color-alone check rejects the label that stays normal
   * weight.
   */
  test(
    "[CC-V07] An over-limit state that changes only color fails the not-color-alone check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content: `
          .usa-label--error, .usa-character-count__status--invalid { font-weight: 400 !important; }
          .usa-input--error { border-width: 1px !important; }
        `,
      });
      await expect(expectOverLimitNotColorAlone(page, input)).rejects.toThrow(
        "The label must turn bold over the limit",
      );
    },
  );

  /**
   * Scenario: emulate forced colors, then read the input's and the textarea's
   * painted borders and Tab to each.
   * Expected: both borders and both focus rings contrast at least 3:1 with
   * the page.
   */
  test(
    "[CC-V09] Forced colors paint both field borders and focus rings with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCharacterCount }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCharacterCount();
      await expectForcedColorsApplied(page);
      await expectBoundaryAndRingContrast(page, input);
      await expectBoundaryAndRingContrast(page, textarea);
    },
  );

  /**
   * Scenario: emulate forced colors, type past the limit in both fields, then
   * read their borders and Tab to each.
   * Expected: the over-limit borders and both focus rings contrast at least
   * 3:1 with the page.
   */
  test(
    "[CC-V09] Forced colors paint both focus rings over the limit",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCharacterCount }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCharacterCount();
      await expectForcedColorsApplied(page);
      await typeOverLimit(page);
      await expectBoundaryAndRingContrast(page, input);
      await expectBoundaryAndRingContrast(page, textarea);
    },
  );

  /**
   * Scenario: emulate forced colors and keep the textarea's focus ring in the
   * page background color with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[CC-V09] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openCharacterCount }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCharacterCount();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsFocusRing(page, textarea)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: emulate forced colors, then compare the input under and over
   * the limit.
   * Expected: over the limit the count words change, the label and count
   * turn bold and the border thickens, so the error does not rest on color.
   */
  test(
    "[CC-V10] Forced colors keep the over-limit words, weight and border width",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCharacterCount }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCharacterCount();
      await expectForcedColorsApplied(page);
      await expectOverLimitNotColorAlone(page, input);
    },
  );
});

describe("disabled variant", () => {
  /**
   * Scenario: read the text input's fill and painted border color in the
   * default story, then in the disabled story.
   * Expected: the disabled fill or border differs from the enabled one by at
   * least 3:1 in lightness, so the unavailable state does not rest on hue.
   */
  test(
    "[CC-V08] A disabled field differs from an enabled one by at least 3:1 in lightness",
    { tags: ["CC-DISABLED-COLOR-ONLY"] },
    async ({ page, openCharacterCount }) => {
      await expectDisabledFieldDiffersInLightness(page, openCharacterCount);
    },
  );

  /**
   * Scenario: disabled fields get the enabled white fill.
   * Expected: the lightness check rejects the disabled field.
   */
  test(
    "[CC-V08] A disabled field styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent =
            ".usa-character-count__field:disabled { background-color: rgb(255, 255, 255) !important; }";
          document.head.append(style);
        });
      });
      await expect(
        expectDisabledFieldDiffersInLightness(page, openCharacterCount),
      ).rejects.toThrow("Disabled and enabled fields must differ in lightness");
    },
  );
});

describe("aria-disabled variant", () => {
  test("[CC-V03] Keyboard focus paints a ring around both aria-disabled fields", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("aria-disabled");
    await expectTabPaintsFocusRing(page, input);
    await expectTabPaintsFocusRing(page, textarea);
  });

  /**
   * Scenario: the aria-disabled input's focus ring is painted in the page
   * background color.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[CC-V03] A background-colored ring on an aria-disabled field fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsFocusRing(page, input)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[CC-V11] Focused fields stay visible below the sticky header", async ({
    page,
    openCharacterCount,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCharacterCount("default", { layout: "sticky" });
    await expectFocusedFieldsClearOfStickyHeader(page);
  });

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the fields below it.
   * Expected: the sticky header check rejects the covered input.
   */
  test(
    "[CC-V11] A header tall enough to cover the field fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await page.setViewportSize(stickyViewport);
      await openCharacterCount("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(
        expectFocusedFieldsClearOfStickyHeader(page),
      ).rejects.toThrow(
        "with-hint-input must be visible and not covered by the sticky header",
      );
    },
  );
});
