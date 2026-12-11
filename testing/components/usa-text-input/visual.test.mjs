import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import {
  expectDisabledLightnessDifference,
  expectTabPaintsFieldRing,
  expectTextContrast,
  paintedBorder,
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
  expectBordersAndRings,
  expectErrorNotColorAlone,
  expectSuccessNotColorAlone,
} from "#components/usa-text-input/paint.mjs";
import {
  errorInput,
  errorTextarea,
  fillFields,
  input,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/** Tab from the stop before each of `fields` paints a ring around it. */
async function expectFocusRings(page, fields) {
  for (const field of fields)
    await expectTabPaintsFieldRing(page, field, { previous: field.previous });
}

/** The label, typed text and any error message of each of `fields`. */
async function expectAllTextContrast(page, fields, state) {
  for (const field of fields)
    for (const part of [
      page.locator(`label[for="${field.id}"]`),
      page.locator(`#${field.id}`),
      ...(field.errorId ? [page.locator(`#${field.errorId}`)] : []),
    ])
      await expectTextContrast(part, { state });
}

/**
 * A disabled field must differ from an enabled one by at least 3:1 in
 * lightness in its fill or its border, measured with relative luminance, which
 * ignores hue. USWDS changes only the fill (to gray), the text color and the
 * cursor; the border stays base-dark.
 */
async function expectUnavailableFieldsDifferInLightness(
  page,
  openTextInput,
  variant,
) {
  const surfaces = async (field) => {
    const element = page.locator(`#${field.id}`);
    return {
      fill: (await solidColors(element)).fill,
      border: (await paintedBorder(page, element)).color,
    };
  };
  await openTextInput("default");
  const enabled = [await surfaces(input), await surfaces(textarea)];
  await openTextInput(variant);
  for (const [index, field] of [input, textarea].entries())
    expectDisabledLightnessDifference(enabled[index], await surfaces(field), {
      description: `Unavailable and available ${field.id} fields`,
    });
}

/**
 * In the consumer sticky header example, Tab brings each field into view below
 * the header. The textarea may extend past the bottom of the viewport, but its
 * top edge is on screen and the header covers none of it.
 */
async function expectFocusedFieldsClearOfStickyHeader(page) {
  await page.locator("#before-text-input").focus();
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
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors.
 */
const invisibleRing = `
  .usa-input, .usa-textarea { forced-color-adjust: none !important; }
  .usa-input:focus, .usa-textarea:focus { outline-color: rgb(255, 255, 255) !important; }
`;

/** Adds `css` to every page the test opens, before USWDS styles apply. */
async function styleEveryPage(page, css) {
  await page.addInitScript((content) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = content;
      document.head.append(style);
    });
  }, css);
}

describe("default variant", () => {
  test("[TI-V01] Keyboard focus paints a ring around the input and the textarea", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectFocusRings(page, [input, textarea]);
  });

  test("[TI-V03] The labels and typed text have at least 4.5:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await fillFields(page);
    await expectAllTextContrast(page, [input, textarea], "typed");
  });

  test("[TI-V04] Both field borders and focus rings have at least 3:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectBordersAndRings(page, [input, textarea]);
  });

  /**
   * Scenario: emulate forced colors, then read both fields' painted borders
   * and Tab to each.
   * Expected: both borders and both focus rings contrast at least 3:1 with
   * the page.
   */
  test(
    "[TI-V08] Forced colors paint both field borders and focus rings with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openTextInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTextInput("default");
      await expectForcedColorsApplied(page);
      await expectBordersAndRings(page, [input, textarea]);
    },
  );
});

describe("error variant", () => {
  test("[TI-V01] Keyboard focus paints a ring around both fields with errors", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectFocusRings(page, [errorInput, errorTextarea]);
  });

  test("[TI-V03] The labels, error messages and typed text have at least 4.5:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await fillFields(page);
    await expectAllTextContrast(page, [errorInput, errorTextarea], "error");
  });

  test("[TI-V04] Both error borders and focus rings have at least 3:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectBordersAndRings(page, [errorInput, errorTextarea]);
  });

  test("[TI-V06] The error state adds a message, a bold label and a thicker border, not only color", async ({
    page,
    openTextInput,
  }) => {
    await expectErrorNotColorAlone(page, openTextInput);
  });

  /**
   * Scenario: emulate forced colors, where every text and border paints in
   * the same system color, then compare each field with the default story.
   * Expected: the error message, the bold label and the 4px border stay, so
   * the error does not rest on color.
   */
  test(
    "[TI-V09] Forced colors keep the error message, bold label and thicker border",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openTextInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTextInput("error");
      await expectForcedColorsApplied(page);
      await expectErrorNotColorAlone(page, openTextInput);
    },
  );
});

describe("success configuration", () => {
  test("[TI-V01] Keyboard focus paints a ring around both fields marked successful", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await expectFocusRings(page, [input, textarea]);
  });

  test("[TI-V03] The labels and typed text have at least 4.5:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await fillFields(page);
    await expectAllTextContrast(page, [input, textarea], "success");
  });

  test("[TI-V04] Both success borders and focus rings have at least 3:1 contrast", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await expectBordersAndRings(page, [input, textarea]);
  });

  test("[TI-V07] The success state thickens both field borders, not only their color", async ({
    page,
    openTextInput,
  }) => {
    await expectSuccessNotColorAlone(page, openTextInput);
  });

  /**
   * Scenario: emulate forced colors, where both borders paint in the same
   * system color, then compare each field with the default story.
   * Expected: the 4px success border stays.
   */
  test(
    "[TI-V09] Forced colors keep the thicker success borders",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openTextInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTextInput("success");
      await expectForcedColorsApplied(page);
      await expectSuccessNotColorAlone(page, openTextInput);
    },
  );
});

describe("disabled variant", () => {
  /**
   * Scenario: read both fields' fill and painted border color in the default
   * story, then in the disabled story.
   * Expected: each disabled fill or border differs from the enabled one by at
   * least 3:1 in lightness, so the unavailable state does not rest on a
   * slight shade.
   */
  test(
    "[TI-V05] Disabled fields differ from enabled ones by at least 3:1 in lightness",
    { tags: ["TI-DISABLED-COLOR-ONLY"] },
    async ({ page, openTextInput }) => {
      await expectUnavailableFieldsDifferInLightness(
        page,
        openTextInput,
        "disabled",
      );
    },
  );
});

describe("aria-disabled variant", () => {
  test("[TI-V02] Keyboard focus paints a ring around both aria-disabled fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectFocusRings(page, [input, textarea]);
  });

  /**
   * Scenario: read both fields' fill and painted border color in the default
   * story, then in the aria-disabled story.
   * Expected: each aria-disabled fill or border differs from the enabled one
   * by at least 3:1 in lightness.
   */
  test(
    "[TI-V05] Fields marked aria-disabled differ from enabled ones by at least 3:1 in lightness",
    { tags: ["TI-DISABLED-COLOR-ONLY"] },
    async ({ page, openTextInput }) => {
      await expectUnavailableFieldsDifferInLightness(
        page,
        openTextInput,
        "aria-disabled",
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[TI-V10] Focused fields stay visible below the sticky header", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTextInput("default", { layout: "sticky" });
    await expectFocusedFieldsClearOfStickyHeader(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the focused fields' outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[TI-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      await page.addStyleTag({
        content:
          ".usa-input:focus, .usa-textarea:focus { outline-color: transparent !important; }",
      });
      await expect(expectFocusRings(page, [input])).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the aria-disabled textarea's focus ring is painted in the page
   * background color.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[TI-V02] A background-colored ring on an aria-disabled field fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectFocusRings(page, [textarea])).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the error messages are colored rgb(255, 140, 140).
   * Expected: the text contrast check rejects the first error message.
   */
  test(
    "[TI-V03] A light red error message fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await page.addStyleTag({
        content: ".usa-error-message { color: rgb(255, 140, 140) !important; }",
      });
      await fillFields(page);
      await expect(
        expectAllTextContrast(page, [errorInput, errorTextarea], "error"),
      ).rejects.toThrow(/"Helpful error message" \(error\) must contrast/);
    },
  );

  /**
   * Scenario: the field borders are made transparent.
   * Expected: no side of the input border paints its color, and the boundary
   * paint check rejects the border.
   */
  test(
    "[TI-V04] An unpainted field border fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      const element = page.locator(`#${input.id}`);
      const { color } = await paintedBorder(page, element);
      await page.addStyleTag({
        content:
          ".usa-input, .usa-textarea { border-color: transparent !important; }",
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
   * Expected: the lightness check rejects the disabled input.
   */
  test(
    "[TI-V05] A disabled field styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await styleEveryPage(
        page,
        ".usa-input:disabled, .usa-textarea:disabled { background-color: rgb(255, 255, 255) !important; }",
      );
      await expect(
        expectUnavailableFieldsDifferInLightness(
          page,
          openTextInput,
          "disabled",
        ),
      ).rejects.toThrow(
        "Unavailable and available input-type-text fields must differ in lightness",
      );
    },
  );

  /**
   * Scenario: the error labels keep normal weight, the error messages are
   * removed and the error borders keep 1px, so only color changes.
   * Expected: the not-color-alone check rejects the input that gains no
   * message.
   */
  test(
    "[TI-V06] An error state that changes only color fails the not-color-alone check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await styleEveryPage(
        page,
        ".usa-label--error { font-weight: 400 !important; } .usa-input--error { border-width: 1px !important; }",
      );
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          for (const message of document.querySelectorAll(".usa-error-message"))
            message.remove();
          for (const field of document.querySelectorAll("[aria-describedby]"))
            field.removeAttribute("aria-describedby");
        });
      });
      await expect(
        expectErrorNotColorAlone(page, openTextInput),
      ).rejects.toThrow(
        "The error state must add a message to input-type-text",
      );
    },
  );

  /**
   * Scenario: the success borders keep 1px, so only their color changes.
   * Expected: the not-color-alone check rejects the input border that does
   * not thicken.
   */
  test(
    "[TI-V07] A success state that changes only color fails the not-color-alone check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await styleEveryPage(
        page,
        ".usa-input--success { border-width: 1px !important; }",
      );
      await expect(
        expectSuccessNotColorAlone(page, openTextInput),
      ).rejects.toThrow(
        "The input-type-text border must thicken in the success state",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the input's focus ring in the
   * page background color with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[TI-V08] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openTextInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTextInput("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectFocusRings(page, [input])).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the error borders at 1px with
   * normal-weight labels.
   * Expected: the not-color-alone check rejects the label that stays normal
   * weight.
   */
  test(
    "[TI-V09] An error state in forced colors with a normal label fails the not-color-alone check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openTextInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await styleEveryPage(
        page,
        ".usa-label--error { font-weight: 400 !important; } .usa-input--error { border-width: 1px !important; }",
      );
      await openTextInput("error");
      await expectForcedColorsApplied(page);
      await expect(
        expectErrorNotColorAlone(page, openTextInput),
      ).rejects.toThrow(
        "The input-type-text label must turn bold in the error state",
      );
    },
  );

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the fields below it.
   * Expected: the sticky header check rejects the covered input.
   */
  test(
    "[TI-V10] A header tall enough to cover the field fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await page.setViewportSize(stickyViewport);
      await openTextInput("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(
        expectFocusedFieldsClearOfStickyHeader(page),
      ).rejects.toThrow(
        "input-type-text must be visible and not covered by the sticky header",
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
    "[TI-V05] A disabled field with a dark gray fill passes the lightness check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await styleEveryPage(
        page,
        ".usa-input:disabled, .usa-textarea:disabled { background-color: rgb(117, 117, 117) !important; }",
      );
      await expectUnavailableFieldsDifferInLightness(
        page,
        openTextInput,
        "disabled",
      );
    },
  );
});
