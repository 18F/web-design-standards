import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectEachTextContrast, expectTextContrast } from "#support/color.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  expectBoundaries,
  expectFocusRingsContrast,
  expectFocusRingsPainted,
  expectMarksFollowValue,
} from "#components/usa-validation/paint.mjs";
import {
  code,
  comment,
  fieldLocator,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

const textParts =
  "#validation-example :is(.usa-legend, .usa-alert__heading, .usa-checklist__item, .usa-label)";

/**
 * Scenario: read the legend, heading, requirement items and label before
 * typing and the items again with every requirement met, then the submit
 * button's value idle, hovered and held down with the mouse.
 * Expected: each text contrasts at least 4.5:1 with its background, or 3:1
 * when it is large, and the button's value at least 4.5:1 in each state.
 */
async function expectTextsContrast(page, field) {
  await expectEachTextContrast(page.locator(textParts), {
    state: "before typing",
    largeText: true,
    minimumCount: field.requirements.length + 3,
  });
  await typeValue(page, field, field.met);
  await expectEachTextContrast(
    page.locator(`#${field.listId} .usa-checklist__item`),
    { state: "met", largeText: true, minimumCount: field.requirements.length },
  );
  const button = submitButton(page);
  await expectTextContrast(button);
  await button.hover();
  await expectTextContrast(button, { state: "hovered" });
  await page.mouse.down();
  try {
    await expectTextContrast(button, { state: "pressed" });
  } finally {
    await page.mouse.up();
  }
}

/**
 * Scenario: type the value that meets every requirement and read it.
 * Expected: the typed text contrasts at least 4.5:1 with the field.
 */
async function expectTypedTextContrast(page, field) {
  await typeValue(page, field, field.met);
  await fontsSettled(page);
  await expectTextContrast(fieldLocator(page, field));
}

describe("default variant", () => {
  test("[VL-V01] Keyboard focus paints a ring on the field and the submit button", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectFocusRingsPainted(page);
  });

  test("[VL-V02] The field and button focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectFocusRingsContrast(page);
  });

  test("[VL-V03] The form's text and the button's idle, hovered and pressed text have at least 4.5:1 contrast", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectTextsContrast(page, code);
  });

  test("[VL-V04] Typed text has at least 4.5:1 contrast with the field", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectTypedTextContrast(page, code);
  });

  test("[VL-V05] A met requirement shows a check mark with at least 3:1 contrast and an unmet one shows none", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectMarksFollowValue(page, code);
  });

  test("[VL-V06] The field border and the button have at least 3:1 contrast with the page", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectBoundaries(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-V01] Keyboard focus paints a ring on the field and the submit button", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectFocusRingsPainted(page);
  });

  test("[VL-V02] The field and button focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectFocusRingsContrast(page);
  });

  test("[VL-V03] The form's text and the button's idle, hovered and pressed text have at least 4.5:1 contrast", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectTextsContrast(page, comment);
  });

  test("[VL-V04] Typed text has at least 4.5:1 contrast with the field", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectTypedTextContrast(page, comment);
  });

  test("[VL-V05] A met requirement shows a check mark with at least 3:1 contrast and an unmet one shows none", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectMarksFollowValue(page, comment);
  });

  test("[VL-V06] The field border and the button have at least 3:1 contrast with the page", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectBoundaries(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the code form's submit button loses its focus outline.
   * Expected: the focus ring check rejects the button.
   */
  test(
    "[VL-V01] A submit button without an outline fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-form .usa-button:focus { outline: none !important; }",
      });
      await expect(expectFocusRingsPainted(page)).rejects.toThrow(
        'Outline style on input "usa-button"',
      );
    },
  );

  /**
   * Scenario: the code field's focus ring turns white, the color of the page
   * around it.
   * Expected: the ring contrast check rejects the white ring.
   */
  test(
    "[VL-V02] A ring in the page's color fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: `#${code.id}:focus { outline-color: #fff !important; }`,
      });
      await expect(expectFocusRingsContrast(page)).rejects.toThrow(
        /Focus ring contrast with the color \w+ input "usa-input"/,
      );
    },
  );

  /**
   * Scenario: the code form's requirement items take a gray close to the
   * requirement box.
   * Expected: the text contrast check rejects the first item.
   */
  test(
    "[VL-V03] Requirement text close to the box's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-checklist__item { color: #a9aeb1 !important; }",
      });
      await expect(expectTextsContrast(page, code)).rejects.toThrow(
        /"Use at least one uppercase character" \(before typing, [\d.]+px\/400\) must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the code form's submit button text turns a blue close to the
   * button's own while hovered.
   * Expected: the text contrast check rejects the hovered button.
   */
  test(
    "[VL-V03] Hovered button text close to the button's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-form .usa-button:hover { color: #2378c3 !important; }",
      });
      await expect(expectTextsContrast(page, code)).rejects.toThrow(
        '"Submit code" (hovered) must contrast at least 4.5:1',
      );
    },
  );

  /**
   * Scenario: the code field's text turns almost white, like the field.
   * Expected: the text contrast check rejects the typed code.
   */
  test(
    "[VL-V04] Typed text in the field's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: `#${code.id} { color: #f0f0f0 !important; }`,
      });
      await expect(expectTypedTextContrast(page, code)).rejects.toThrow(
        `"${code.met}" must contrast at least 4.5:1`,
      );
    },
  );

  /**
   * Scenario: the code form's check marks fade to a fifth of their opacity.
   * Expected: the mark check rejects the faded mark on the first met item.
   */
  test(
    "[VL-V05] A faded check mark fails the mark check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content:
          ".usa-checklist__item--checked::before { opacity: 0.2 !important; }",
      });
      await expect(expectMarksFollowValue(page, code)).rejects.toThrow(
        'Check mark on "Use at least one uppercase character" contrast',
      );
    },
  );

  /**
   * Scenario: the code form's unmet items paint a blue square in their mark
   * area, so met and unmet differ by the mark's shape only.
   * Expected: the mark check rejects the paint beside an unmet requirement.
   */
  test(
    "[VL-V05] A mark beside an unmet requirement fails the mark check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content:
          ".usa-checklist__item:not(.usa-checklist__item--checked)::before { background-color: #005ea2 !important; }",
      });
      await expect(expectMarksFollowValue(page, code)).rejects.toThrow(
        'Pixels painted beside unmet "Use at least one uppercase character"',
      );
    },
  );

  /**
   * Scenario: the code field's border turns the page's white.
   * Expected: the boundary check rejects the field border.
   */
  test(
    "[VL-V06] A field border in the page's color fails the boundary check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: `#${code.id} { border-color: #fff !important; }`,
      });
      await expect(expectBoundaries(page, code)).rejects.toThrow(
        /border rgb\(255, 255, 255\) must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: the code form's submit button fill turns the page's white.
   * Expected: the boundary check rejects the button's edges.
   */
  test(
    "[VL-V06] A button in the page's color fails the boundary check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-form .usa-button { background-color: #fff !important; }",
      });
      await expect(expectBoundaries(page, code)).rejects.toThrow(
        /Submit button \w+ boundary/,
      );
    },
  );
});
