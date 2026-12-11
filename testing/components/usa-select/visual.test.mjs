import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import {
  expectBorderAndRingContrast,
  expectDisabledLightnessDifference,
  expectEachTextContrast,
  expectTabPaintsFieldRing,
  expectTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  expectArrowContrast,
  expectFocusedTextPainted,
  selectSurfaces,
  valueColors,
} from "#components/usa-select/paint.mjs";
import {
  multipleOptions,
  selectId,
  selectLocator,
  tabToSelect,
} from "#components/usa-select/select.mjs";

const previous = "before-select";
const select = { id: selectId };

/** Tab from the sentinel paints a complete ring around the select. */
const expectFocusRing = (page) =>
  expectTabPaintsFieldRing(page, select, { previous });

const expectBorderAndRing = (page) =>
  expectBorderAndRingContrast(page, select, { previous });

const labelLocator = (page) => page.locator(`label[for="${selectId}"]`);

/** The label and the chosen value of the single select. */
async function expectLabelAndValueContrast(page) {
  await expectTextContrast(labelLocator(page));
  await expectTextContrast(selectLocator(page), {
    colors: await valueColors(page),
  });
}

/** The label and every option of the list that allows several choices. */
async function expectLabelAndOptionContrast(page) {
  await expectTextContrast(labelLocator(page));
  await expectEachTextContrast(selectLocator(page).locator("option"), {
    minimumCount: multipleOptions.length,
  });
}

/**
 * A disabled select must differ from an enabled one by at least 3:1 in
 * lightness in its fill, text or border, measured with relative luminance,
 * which ignores hue.
 */
async function expectUnavailableSelectDiffersInLightness(
  page,
  openSelect,
  variant,
) {
  await openSelect();
  const enabled = await selectSurfaces(page);
  await openSelect(variant);
  const disabled = await selectSurfaces(page);
  expectDisabledLightnessDifference(enabled, disabled, {
    description: "Unavailable and available selects",
  });
}

/**
 * In the consumer sticky header example, Tab brings the select into view
 * below the header, and the header covers none of it.
 */
async function expectFocusedSelectClearOfStickyHeader(page) {
  await tabToSelect(page);
  await expectClearOfStickyHeader(selectLocator(page));
}

/**
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors. The text keeps
 * its unfocused color, so Firefox's focused text shadow does not count as
 * ring pixels.
 */
const invisibleRing = `
  .usa-select { forced-color-adjust: none !important; }
  .usa-select:focus { outline-color: rgb(255, 255, 255) !important; }
  .usa-select:focus { color: rgb(27, 27, 27) !important; text-shadow: none !important; }
`;

describe("default variant", () => {
  test("[SL-V01] Keyboard focus paints a ring around the select", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectFocusRing(page);
  });

  test("[SL-V02] The select border and focus ring have at least 3:1 contrast", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectBorderAndRing(page);
  });

  test("[SL-V03] The label and chosen value have at least 4.5:1 contrast", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectLabelAndValueContrast(page);
  });

  /**
   * Firefox paints the focused value as a black text shadow over transparent
   * text, so the check reads pixels rather than computed colors.
   */
  test("[SL-V04] The chosen value keeps at least 4.5:1 contrast while focused", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectFocusedTextPainted(page);
  });

  test("[SL-V05] The arrow has at least 3:1 contrast with the select fill", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectArrowContrast(page);
  });

  /**
   * Scenario: emulate forced colors, then read the select's painted border
   * and arrow and Tab to it.
   * Expected: the border and the focus ring contrast at least 3:1 with the
   * page, and the arrow the browser draws contrasts 3:1 with the fill.
   */
  test(
    "[SL-V07] Forced colors paint the border, focus ring and arrow with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS", "SL-FOCUS-HIDDEN-FORCED-COLORS"] },
    async ({ page, openSelect }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSelect();
      await expectForcedColorsApplied(page);
      await expectBorderAndRing(page);
      await expectArrowContrast(page);
    },
  );
  /**
   * Scenario: emulate forced colors, read the chosen value's text pixels,
   * then Tab to the select.
   * Expected: every pixel that contrasted 4.5:1 with the fill still does.
   */
  test(
    "[SL-V04] Forced colors keep the chosen value painted while focused",
    { tags: ["WEBKIT-FORCED-COLORS", "SL-FOCUS-HIDDEN-FORCED-COLORS"] },
    async ({ page, openSelect }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSelect();
      await expectForcedColorsApplied(page);
      await expectFocusedTextPainted(page);
    },
  );
});

describe("multiple variant", () => {
  test("[SL-V01] Keyboard focus paints a ring around the select", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectFocusRing(page);
  });

  test("[SL-V02] The select border and focus ring have at least 3:1 contrast", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectBorderAndRing(page);
  });

  test("[SL-V03] The label and each option have at least 4.5:1 contrast", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectLabelAndOptionContrast(page);
  });

  test("[SL-V04] The options keep at least 4.5:1 contrast while focused", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectFocusedTextPainted(page);
  });

  /**
   * Scenario: emulate forced colors, read the options' text pixels, then Tab
   * to the list.
   * Expected: every pixel that contrasted 4.5:1 with the fill still does.
   */
  test(
    "[SL-V04] Forced colors keep the options painted while focused",
    { tags: ["WEBKIT-FORCED-COLORS", "SL-FOCUS-HIDDEN-FORCED-COLORS"] },
    async ({ page, openSelect }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSelect("multiple");
      await expectForcedColorsApplied(page);
      await expectFocusedTextPainted(page);
    },
  );

  /**
   * Scenario: emulate forced colors, then read the list's painted border and
   * Tab to it.
   * Expected: the border and the focus ring contrast at least 3:1 with the
   * page.
   */
  test(
    "[SL-V07] Forced colors paint the border and focus ring with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS", "SL-FOCUS-HIDDEN-FORCED-COLORS"] },
    async ({ page, openSelect }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSelect("multiple");
      await expectForcedColorsApplied(page);
      await expectBorderAndRing(page);
    },
  );
});

describe("disabled variant", () => {
  /**
   * Scenario: read the select's fill, text and painted border colors in the
   * default story, then in the disabled story.
   * Expected: one of them differs from the enabled one by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue.
   */
  test(
    "[SL-V06] A disabled select differs from an enabled one by at least 3:1 in lightness",
    { tags: ["SL-DISABLED-COLOR-ONLY"] },
    async ({ page, openSelect }) => {
      await expectUnavailableSelectDiffersInLightness(
        page,
        openSelect,
        "disabled",
      );
    },
  );
});

describe("aria-disabled variant", () => {
  test("[SL-V08] Keyboard focus paints a ring around the aria-disabled select", async ({
    page,
    openSelect,
  }) => {
    await openSelect("aria-disabled");
    await expectFocusRing(page);
  });

  /**
   * Scenario: read the select's fill, text and painted border colors in the
   * default story, then in the aria-disabled story.
   * Expected: one of them differs from the enabled one by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue.
   */
  test(
    "[SL-V06] An aria-disabled select differs from an enabled one by at least 3:1 in lightness",
    { tags: ["SL-DISABLED-COLOR-ONLY"] },
    async ({ page, openSelect }) => {
      await expectUnavailableSelectDiffersInLightness(
        page,
        openSelect,
        "aria-disabled",
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[SL-V09] The focused select stays visible below the sticky header", async ({
    page,
    openSelect,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSelect("default", { layout: "sticky" });
    await expectFocusedSelectClearOfStickyHeader(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the focused select's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[SL-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content: ".usa-select:focus { outline-color: transparent !important; }",
      });
      await expect(expectFocusRing(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the select border is colored rgb(200, 200, 200).
   * Expected: the boundary contrast check rejects the pale border.
   */
  test(
    "[SL-V02] A pale border fails the boundary contrast check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content: ".usa-select { border-color: rgb(200, 200, 200) !important; }",
      });
      await expect(expectBorderAndRing(page)).rejects.toThrow(
        "options border contrast",
      );
    },
  );

  /**
   * Scenario: the select's text is colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the chosen value.
   */
  test(
    "[SL-V03] A light gray value fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content: ".usa-select { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectLabelAndValueContrast(page)).rejects.toThrow(
        /must contrast at least 4\.5:1 with its background: rgb\(170, 170, 170\)/,
      );
    },
  );

  /**
   * Scenario: the options of the list are colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the first option.
   */
  test(
    "[SL-V03] A light gray option list fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect("multiple");
      await page.addStyleTag({
        content: ".usa-select option { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectLabelAndOptionContrast(page)).rejects.toThrow(
        /"- Select -" must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the focused select paints its text transparent with no
   * shadow.
   * Expected: the focused text check rejects the text pixels it loses.
   */
  test(
    "[SL-V04] A value hidden while focused fails the focused text check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content:
          ".usa-select:focus { color: transparent !important; text-shadow: none !important; }",
      });
      await expect(expectFocusedTextPainted(page)).rejects.toThrow(
        /The select text must keep 4.5:1 while focused/,
      );
    },
  );

  /**
   * Scenario: the arrow image is replaced with a solid rgb(220, 220, 220)
   * 12px square.
   * Expected: the arrow contrast check rejects the pale arrow.
   */
  test(
    "[SL-V05] A pale arrow fails the arrow contrast check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content:
          ".usa-select { background-image: linear-gradient(rgb(220, 220, 220), rgb(220, 220, 220)) !important; background-size: 12px !important; }",
      });
      await expect(expectArrowContrast(page)).rejects.toThrow(
        /The arrow rgb\(220, 220, 220\) must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: disabled selects get the enabled white fill and ink text.
   * Expected: the lightness check rejects the disabled select.
   */
  test(
    "[SL-V06] A disabled select styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent =
            ".usa-select:disabled { background-color: rgb(255, 255, 255) !important; color: rgb(27, 27, 27) !important; }";
          document.head.append(style);
        });
      });
      await expect(
        expectUnavailableSelectDiffersInLightness(page, openSelect, "disabled"),
      ).rejects.toThrow(
        "Unavailable and available selects must differ in lightness",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the select's focus ring in the
   * page background color with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[SL-V07] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openSelect }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSelect();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectFocusRing(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the aria-disabled select's focus ring is painted in the page
   * background color.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[SL-V08] A background-colored ring on an aria-disabled select fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectFocusRing(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the select below it.
   * Expected: the sticky header check rejects the covered select.
   */
  test(
    "[SL-V09] A header tall enough to cover the select fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.setViewportSize(stickyViewport);
      await openSelect("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(
        expectFocusedSelectClearOfStickyHeader(page),
      ).rejects.toThrow(
        "options must be visible and not covered by the sticky header",
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: disabled selects get a dark gray rgb(117, 117, 117) fill.
   * Expected: the lightness check accepts a fill 4.6:1 away from the enabled
   * white, so its rejection of the shipped colors is not a measuring fault.
   */
  test(
    "[SL-V06] A disabled select with a dark gray fill passes the lightness check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent =
            ".usa-select:disabled { background-color: rgb(117, 117, 117) !important; }";
          document.head.append(style);
        });
      });
      await expectUnavailableSelectDiffersInLightness(
        page,
        openSelect,
        "disabled",
      );
    },
  );
});
