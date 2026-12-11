import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";
import { expectTextContrast } from "#support/color.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectBoundaries,
  expectFocusRingsPainted,
  expectMarksFollowValue,
} from "#components/usa-validation/paint.mjs";
import {
  code,
  comment,
  submitButton,
} from "#components/usa-validation/validation.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "validation",
  startFixtureServer,
});

/**
 * Scenario: under an installed palette, open `field`'s story, then read the
 * field border and the button edge.
 * Expected: OS and browser palettes agree; the border and the edge contrast
 * at least 3:1 with the page.
 */
const expectBoundariesPainted = (field) => (page) =>
  expectBoundaries(page, field);

/**
 * Scenario: under an installed palette, open a story, then read the submit
 * button's text.
 * Expected: OS and browser palettes agree; the text contrasts at least 4.5:1
 * with the button.
 */
const expectButtonTextPainted = (page) =>
  expectTextContrast(submitButton(page), { state: "installed palette" });

/**
 * Scenario: under an installed palette, open a story, then Tab onto the
 * field and the button.
 * Expected: OS and browser palettes agree; focus paints a ring on the field
 * and the button.
 */
const expectFocusPainted = (page) => expectFocusRingsPainted(page);

/**
 * Scenario: under an installed palette, open `field`'s story and read each
 * item's mark area before typing, with every requirement met and with every
 * requirement unmet again.
 * Expected: OS and browser palettes agree; each met requirement keeps a check
 * mark at least 3:1 against the requirement box and unmet ones paint none.
 */
const expectMarksPainted = (field) => (page) =>
  expectMarksFollowValue(page, field);

describe("installed light palette", () => {
  describe("default variant", () => {
    /**
     * Scenario: under the installed light palette, open the code story and
     * read the field border and the button edge.
     * Expected: the border and the edge contrast at least 3:1 with the page.
     */
    test(
      "[VL-W01] The field border and the button edges stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          code.variant,
          expectBoundariesPainted(code),
        );
      },
    );

    /**
     * Scenario: under the installed light palette, open the code story and
     * read the submit button's text.
     * Expected: the text contrasts at least 4.5:1 with the button.
     */
    test(
      "[VL-W02] The button text has at least 4.5:1 contrast",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          code.variant,
          expectButtonTextPainted,
        );
      },
    );

    /**
     * Scenario: under the installed light palette, open the code story and
     * Tab onto the field and the button.
     * Expected: focus paints a ring on the field and the button.
     */
    test(
      "[VL-W03] Keyboard focus stays visible on the field and the button",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette("light", code.variant, expectFocusPainted);
      },
    );

    test(
      "[VL-W01] The check mark beside each met requirement stays visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          code.variant,
          expectMarksPainted(code),
        );
      },
    );
  });

  describe("textarea variant", () => {
    /**
     * Scenario: under the installed light palette, open the comment story
     * and read the field border and the button edge.
     * Expected: the border and the edge contrast at least 3:1 with the page.
     */
    test(
      "[VL-W01] The field border and the button edges stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          comment.variant,
          expectBoundariesPainted(comment),
        );
      },
    );

    /**
     * Scenario: under the installed light palette, open the comment story
     * and read the submit button's text.
     * Expected: the text contrasts at least 4.5:1 with the button.
     */
    test(
      "[VL-W02] The button text has at least 4.5:1 contrast",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          comment.variant,
          expectButtonTextPainted,
        );
      },
    );

    /**
     * Scenario: under the installed light palette, open the comment story
     * and Tab onto the field and the button.
     * Expected: focus paints a ring on the field and the button.
     */
    test(
      "[VL-W03] Keyboard focus stays visible on the field and the button",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          comment.variant,
          expectFocusPainted,
        );
      },
    );

    test(
      "[VL-W01] The check mark beside each met requirement stays visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          comment.variant,
          expectMarksPainted(comment),
        );
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    /**
     * Scenario: under the installed dark palette, open the code story and
     * read the field border and the button edge.
     * Expected: the border and the edge contrast at least 3:1 with the page.
     */
    test(
      "[VL-W01] The field border and the button edges stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          code.variant,
          expectBoundariesPainted(code),
        );
      },
    );

    /**
     * Scenario: under the installed dark palette, open the code story and
     * read the submit button's text.
     * Expected: the text contrasts at least 4.5:1 with the button.
     */
    test(
      "[VL-W02] The button text has at least 4.5:1 contrast",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          code.variant,
          expectButtonTextPainted,
        );
      },
    );

    /**
     * Scenario: under the installed dark palette, open the code story and
     * Tab onto the field and the button.
     * Expected: focus paints a ring on the field and the button.
     */
    test(
      "[VL-W03] Keyboard focus stays visible on the field and the button",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette("dark", code.variant, expectFocusPainted);
      },
    );

    /**
     * Scenario: under the installed dark palette, open the code story and
     * read each item's mark area before typing, with both requirements met
     * and with both unmet again.
     * Expected: each met requirement keeps a check mark at least 3:1 against
     * the requirement box, and unmet ones paint none.
     */
    test(
      "[VL-W01] The check mark beside each met requirement stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["VL-CHECK-MARK-CONTRAST-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette(
          "dark",
          code.variant,
          expectMarksPainted(code),
        );
      },
    );
  });

  describe("textarea variant", () => {
    /**
     * Scenario: under the installed dark palette, open the comment story and
     * read the field border and the button edge.
     * Expected: the border and the edge contrast at least 3:1 with the page.
     */
    test(
      "[VL-W01] The field border and the button edges stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          comment.variant,
          expectBoundariesPainted(comment),
        );
      },
    );

    /**
     * Scenario: under the installed dark palette, open the comment story and
     * read the submit button's text.
     * Expected: the text contrasts at least 4.5:1 with the button.
     */
    test(
      "[VL-W02] The button text has at least 4.5:1 contrast",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          comment.variant,
          expectButtonTextPainted,
        );
      },
    );

    /**
     * Scenario: under the installed dark palette, open the comment story and
     * Tab onto the field and the button.
     * Expected: focus paints a ring on the field and the button.
     */
    test(
      "[VL-W03] Keyboard focus stays visible on the field and the button",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette("dark", comment.variant, expectFocusPainted);
      },
    );

    /**
     * Scenario: under the installed dark palette, open the comment story and
     * read the item's mark area before typing, with the requirement met and
     * with it unmet again.
     * Expected: the met requirement keeps a check mark at least 3:1 against
     * the requirement box, and the unmet one paints none.
     */
    test(
      "[VL-W01] The check mark beside each met requirement stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["VL-CHECK-MARK-CONTRAST-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette(
          "dark",
          comment.variant,
          expectMarksPainted(comment),
        );
      },
    );
  });
});
