import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectFocusRingsPainted,
  expectForcedBoundaries,
  expectMarksFollowValue,
} from "#components/usa-validation/paint.mjs";
import { code, comment } from "#components/usa-validation/validation.mjs";

/**
 * Scenario: emulate forced colors and open the story.
 * Expected: the browser replaces authored colors with system colors, so the
 * checks that follow measure the forced palette.
 */
async function openForced(page, openValidation, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openValidation(variant);
  await expectForcedColorsApplied(page);
}

/**
 * Scenario: emulate forced colors in the code story and check the check
 * marks, the field border, the button edge and its text, and the focus rings.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    /**
     * Scenario: emulate forced colors, then read each item's mark area before
     * typing, with both requirements met and with both unmet again.
     * Expected: each met requirement keeps a check mark at least 3:1 against
     * the requirement box, and unmet ones paint none.
     */
    test(
      "[VL-V07] Forced colors keep the check mark beside each met requirement",
      { tags: ["VL-REQUIREMENT-GLYPH-FORCED-COLORS"] },
      async ({ page, openValidation }) => {
        await openForced(page, openValidation, "default");
        await expectMarksFollowValue(page, code);
      },
    );

    test("[VL-V08] Forced colors keep the field border, the button edge and its text visible", async ({
      page,
      openValidation,
    }) => {
      await openForced(page, openValidation, "default");
      await expectForcedBoundaries(page, code);
    });

    test("[VL-V09] Forced colors keep a focus ring on the field and the submit button", async ({
      page,
      openValidation,
    }) => {
      await openForced(page, openValidation, "default");
      await expectFocusRingsPainted(page);
    });
  },
);

/**
 * Scenario: emulate forced colors in the comment story and check the check
 * mark, the field border, the button edge and its text, and the focus rings.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "textarea variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    /**
     * Scenario: emulate forced colors, then read the item's mark area before
     * typing, with the requirement met and with it unmet again.
     * Expected: the met requirement keeps a check mark at least 3:1 against
     * the requirement box, and the unmet one paints none.
     */
    test(
      "[VL-V07] Forced colors keep the check mark beside each met requirement",
      { tags: ["VL-REQUIREMENT-GLYPH-FORCED-COLORS"] },
      async ({ page, openValidation }) => {
        await openForced(page, openValidation, "textarea");
        await expectMarksFollowValue(page, comment);
      },
    );

    test("[VL-V08] Forced colors keep the field border, the button edge and its text visible", async ({
      page,
      openValidation,
    }) => {
      await openForced(page, openValidation, "textarea");
      await expectForcedBoundaries(page, comment);
    });

    test("[VL-V09] Forced colors keep a focus ring on the field and the submit button", async ({
      page,
      openValidation,
    }) => {
      await openForced(page, openValidation, "textarea");
      await expectFocusRingsPainted(page);
    });
  },
);

/**
 * Scenario: emulate forced colors and break the mark area, the field border
 * or the button's ring with a system color that matches what is behind it.
 * Expected: each forced colors check rejects its broken part. WebKit ignores
 * emulated forced colors, so these controls cannot bite there.
 */
describe("negative controls", { tags: ["WEBKIT-FORCED-COLORS"] }, () => {
  /**
   * Scenario: with forced colors emulated, the code form's unmet items paint
   * a CanvasText square in their mark area.
   * Expected: the mark check rejects the paint beside an unmet requirement.
   */
  test(
    "[VL-V07] A mark beside an unmet requirement fails the forced-colors mark check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openForced(page, openValidation, "default");
      await page.addStyleTag({
        content:
          ".usa-checklist__item:not(.usa-checklist__item--checked)::before { forced-color-adjust: none; background-color: CanvasText !important; }",
      });
      await expect(expectMarksFollowValue(page, code)).rejects.toThrow(
        'Pixels painted beside unmet "Use at least one uppercase character"',
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, the code field's border takes the
   * page's Canvas color.
   * Expected: the boundary check rejects the field border.
   */
  test(
    "[VL-V08] A border in the page color fails the forced-colors boundary check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openForced(page, openValidation, "default");
      await page.addStyleTag({
        content: `#${code.id} { border-color: Canvas !important; }`,
      });
      await expect(expectForcedBoundaries(page, code)).rejects.toThrow(
        /border rgb.* must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, the code form's submit button
   * ring takes the page's Canvas color.
   * Expected: the focus ring check finds no ring painted on the button.
   */
  test(
    "[VL-V09] A ring in the page color fails the forced-colors focus ring check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openForced(page, openValidation, "default");
      await page.addStyleTag({
        content:
          ".usa-form .usa-button:focus { outline-color: Canvas !important; }",
      });
      await expect(expectFocusRingsPainted(page)).rejects.toThrow(
        /input "usa-button": .*Keyboard focus must paint visible pixels/,
      );
    },
  );
});
