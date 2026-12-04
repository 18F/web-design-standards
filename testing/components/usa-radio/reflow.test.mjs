import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  lengthenHintAndError,
  openRightToLeft,
  showError,
} from "#support/forms.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectIndicatorsClearOfText,
  expectRadioLabelsFit,
  expectTextBlocksFit,
} from "#components/usa-radio/fit.mjs";
import { inputAt, labelAt } from "#components/usa-radio/example.mjs";

const longLabel =
  "Send accessible notices about my application using the contact method I selected in my account preferences.";

/**
 * The consumer validation example shows a legend, four labels, a hint and,
 * after an empty submission, the USWDS error message.
 */
const validationBlocks = 7;

const longText = {
  hint: "Choose the historical figure whose portrait should appear on the printed certificate that we mail to the address in your account.",
  error:
    "Select one historical figure before continuing so that we can prepare the certificate you requested for your household.",
};

/**
 * Lengthens the first label, then expects the labels to fit before and after
 * ArrowDown selects the second radio.
 */
async function expectLongLabelFitsAndArrowSelects(page) {
  await labelAt(page, 0).evaluate((element, text) => {
    element.firstChild.textContent = text;
  }, longLabel);
  await expectRadioLabelsFit(page);
  await page.locator("#before-radio").focus();
  await page.keyboard.press("Tab");
  expect(await isFocused(inputAt(page, 0))).toBe(true);
  await page.keyboard.press("ArrowDown");
  expect(await inputAt(page, 1).isChecked()).toBe(true);
  await expectRadioLabelsFit(page);
}

/**
 * Applies the specified text spacing, then expects the labels to fit before and
 * after ArrowDown selects the second radio.
 */
async function expectTextSpacingKeepsRadiosUsable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectRadioLabelsFit(page);
  await page.locator("#before-radio").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  expect(await inputAt(page, 1).isChecked()).toBe(true);
  await expectRadioLabelsFit(page);
}

describe("default variant", () => {
  test("[RB-R01] Labels fit and arrow selection works at 320px", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("default");
    await expectLongLabelFitsAndArrowSelects(page);
  });

  test("[RB-R02] Text spacing preserves labels and keyboard selection", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("default");
    await expectTextSpacingKeepsRadiosUsable(page);
  });

  /**
   * Scenario: move every input far past the right edge of the page.
   * Expected: the label fit check reports horizontal scrolling.
   */
  test(
    "[RB-R05] An input far past the right edge fails the label fit check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content:
          ".usa-radio__input { left: auto !important; right: -999em !important; }",
      });
      await expect(expectRadioLabelsFit(page)).rejects.toThrow(
        "Radio content must not require horizontal scrolling",
      );
    },
  );
});

describe("tile variant", () => {
  test("[RB-R01] Labels fit and arrow selection works at 320px", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("tile");
    await expectLongLabelFitsAndArrowSelects(page);
  });

  test("[RB-R02] Text spacing preserves labels and keyboard selection", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("tile");
    await expectTextSpacingKeepsRadiosUsable(page);
  });

  /**
   * Scenario: cap the tile description at 1px tall with hidden overflow.
   * Expected: the label fit check reports the clipped text.
   */
  test(
    "[RB-R01] A clipped tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await page.addStyleTag({
        content:
          ".usa-checkbox__label-description { max-height: 1px !important; overflow: hidden !important; }",
      });
      await expect(expectRadioLabelsFit(page)).rejects.toThrow(
        "Text is clipped",
      );
    },
  );
});

describe("consumer validation example", () => {
  /**
   * Scenario: 320px width, long hint and error message, empty
   * submission.
   * Expected: legend, hint, labels and error message are unclipped, do not
   * overlap and need no horizontal scrolling.
   */
  test("[RB-R03] The legend, hint and error message fit at 320px", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("validation");
    await lengthenHintAndError(page, "radio", longText);
    await showError(page, "radio");
    await expectTextBlocksFit(page, validationBlocks);
  });

  /**
   * Scenario: specified line, paragraph, letter and word spacing on the long
   * hint and error message at 320px.
   * Expected: legend, hint, labels and error message are unclipped and do not
   * overlap.
   */
  test("[RB-R04] Text spacing keeps the legend, hint and error message readable", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRadio("validation");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenHintAndError(page, "radio", longText);
    await showError(page, "radio");
    await expectTextBlocksFit(page, validationBlocks);
  });

  /**
   * Scenario: at 320px, stop the long error message from wrapping, then submit
   * with nothing selected.
   * Expected: the text fit check reports text outside its box.
   */
  test(
    "[RB-R03] An error message that cannot wrap fails the text fit check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await page.setViewportSize(narrowViewport);
      await openRadio("validation");
      await page.addStyleTag({
        content: "#radio-error { white-space: nowrap !important; }",
      });
      await lengthenHintAndError(page, "radio", longText);
      await showError(page, "radio");
      await expect(expectTextBlocksFit(page, validationBlocks)).rejects.toThrow(
        "Text extends outside label",
      );
    },
  );

  /**
   * Scenario: with text spacing applied at 320px, cap the long hint at 1.5em
   * tall with hidden overflow.
   * Expected: the text fit check reports the clipped hint.
   */
  test(
    "[RB-R04] A hint capped at one line fails the text fit check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await page.setViewportSize(narrowViewport);
      await openRadio("validation");
      await page.addStyleTag({
        content: `${textSpacingCss()} #radio-hint { max-height: 1.5em !important; overflow: hidden !important; }`,
      });
      await lengthenHintAndError(page, "radio", longText);
      await showError(page, "radio");
      await expect(expectTextBlocksFit(page, validationBlocks)).rejects.toThrow(
        "Text is clipped by P",
      );
    },
  );
});

describe("right-to-left default variant", () => {
  /**
   * Scenario: the shipped radio group in a `dir="rtl"` document.
   * Expected: every label fits the viewport with no horizontal scrolling.
   */
  test(
    "[RB-R05] Labels fit with no horizontal scrolling",
    { tags: ["RB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openRadio }) => {
      await openRightToLeft(page, openRadio, "default");
      await expectRadioLabelsFit(page);
    },
  );

  test("[RB-R05] Radio indicators stay clear of their label text", async ({
    page,
    openRadio,
  }) => {
    await openRightToLeft(page, openRadio, "default");
    await expectIndicatorsClearOfText(page);
  });

  /**
   * Scenario: in the right-to-left group, remove the label padding that makes
   * room for the indicator.
   * Expected: the overlap check reports an indicator over its label text.
   */
  test(
    "[RB-R05] An indicator drawn over its label text fails the overlap check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRightToLeft(page, openRadio, "default");
      await page.addStyleTag({
        content: ".usa-radio__label { padding-left: 0 !important; }",
      });
      await expect(expectIndicatorsClearOfText(page)).rejects.toThrow(
        "covers its label text",
      );
    },
  );
});

describe("right-to-left tile variant", () => {
  /**
   * Scenario: the tile radios in a `dir="rtl"` document.
   * Expected: every label fits the viewport with no horizontal scrolling.
   */
  test(
    "[RB-R05] Labels fit with no horizontal scrolling",
    { tags: ["RB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openRadio }) => {
      await openRightToLeft(page, openRadio, "tile");
      await expectRadioLabelsFit(page);
    },
  );

  test("[RB-R05] Radio indicators stay clear of their label text", async ({
    page,
    openRadio,
  }) => {
    await openRightToLeft(page, openRadio, "tile");
    await expectIndicatorsClearOfText(page);
  });
});
