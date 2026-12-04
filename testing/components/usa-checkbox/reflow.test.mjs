import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  lengthenHintAndError,
  openRightToLeft,
  showError,
} from "#support/forms.mjs";
import {
  expectLabelsFit,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import {
  expectCheckboxLabelsFit,
  expectGridLabelsFit,
  expectIndicatorsClearOfText,
  expectTextBlocksFit,
  gridColumns,
} from "#components/usa-checkbox/fit.mjs";

const firstInput = (page) => page.getByRole("checkbox").first();

const firstLabel = (page) => page.locator(".usa-checkbox__label").first();

const expectFocused = async (page, input) =>
  expectFocus(page, await input.getAttribute("id"));

const longLabel =
  "Send accessible notices about my application using the contact method I selected in my account preferences.";

/**
 * The consumer validation example shows a legend, four labels, a hint and,
 * after an empty submission, the USWDS error message.
 */
const validationBlocks = 7;

/**
 * The repeated example has two groups, each with a legend and a `.usa-hint`.
 */
const expectGroupHintsFit = (page) =>
  expectLabelsFit(page, {
    selector: ".usa-legend, .usa-hint, .usa-checkbox__label",
    noun: "Checkbox group text",
    count: 12,
  });

const longText = {
  hint: "Choose every historical figure whose portrait should appear on the printed certificate that we mail to the address in your account.",
  error:
    "Select Frederick Douglass before continuing so that we can prepare the certificate you requested for your household.",
};

/**
 * Tabs through every enabled checkbox, toggling each with Space and expecting
 * the labels to still fit.
 */
async function expectEachCheckboxOperableWhileLabelsFit(page) {
  await page.locator("#before-checkbox").focus();
  for (const input of await page
    .locator('input[type="checkbox"]:not(:disabled)')
    .all()) {
    await page.keyboard.press("Tab");
    await expectFocused(page, input);
    const before = await input.isChecked();
    await page.keyboard.press("Space");
    expect(await input.isChecked()).toBe(!before);
    await expectCheckboxLabelsFit(page);
  }
}

async function expectLabelFitRejectsDescription(page, style) {
  await page.addStyleTag({
    content: `.usa-checkbox__label-description { ${style} }`,
  });
  await expect(expectCheckboxLabelsFit(page)).rejects.toThrow(
    /Text is (hidden|clipped|transparent)/,
  );
}

describe("default variant", () => {
  test("[CB-R01] Labels fit and checkboxes work at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("default");
    await expectCheckboxLabelsFit(page);
    await expectEachCheckboxOperableWhileLabelsFit(page);
  });

  test("[CB-R02] Text spacing preserves labels, descriptions and keyboard operation", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectCheckboxLabelsFit(page);
    await page.locator("#before-checkbox").focus();
    await page.keyboard.press("Tab");
    await expectFocused(page, firstInput(page));
    await page.keyboard.press("Space");
    expect(await firstInput(page).isChecked()).toBe(false);
    await expectCheckboxLabelsFit(page);
  });

  test("[CB-R03] A long label wraps without clipping or covering another checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("default");
    await firstLabel(page).evaluate((element, text) => {
      element.firstChild.textContent = text;
    }, longLabel);
    await expectCheckboxLabelsFit(page);
    await firstLabel(page).click();
    expect(await firstInput(page).isChecked()).toBe(false);
  });

  /**
   * Scenario: at 320px, move every checkbox input 999em past the right edge,
   * where a left-to-right page can scroll to it, as the right-to-left layout
   * does with the left offset.
   * Expected: the label fit check reports the horizontal scrolling.
   */
  test(
    "[CB-R07] An input far past the right edge fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await page.setViewportSize(narrowViewport);
      await openCheckbox("default");
      await page.addStyleTag({
        content:
          ".usa-checkbox__input { left: auto !important; right: -999em !important; }",
      });
      await expect(expectCheckboxLabelsFit(page)).rejects.toThrow(
        "Checkbox content must not require horizontal scrolling",
      );
    },
  );
});

describe("tile variant", () => {
  test("[CB-R01] Labels fit and checkboxes work at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("tile");
    await expectCheckboxLabelsFit(page);
    await expectEachCheckboxOperableWhileLabelsFit(page);
  });

  test("[CB-R02] Text spacing preserves labels, descriptions and keyboard operation", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("tile");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectCheckboxLabelsFit(page);
    await page.locator("#before-checkbox").focus();
    await page.keyboard.press("Tab");
    await expectFocused(page, firstInput(page));
    await page.keyboard.press("Space");
    expect(await firstInput(page).isChecked()).toBe(false);
    await expectCheckboxLabelsFit(page);
  });

  test("[CB-R03] A long label wraps without clipping or covering another checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("tile");
    await firstLabel(page).evaluate((element, text) => {
      element.firstChild.textContent = text;
    }, longLabel);
    await expectCheckboxLabelsFit(page);
    await firstLabel(page).click();
    expect(await firstInput(page).isChecked()).toBe(false);
  });

  /**
   * Scenario: hide the tile descriptions with `display: none`.
   * Expected: the label fit check reports the hidden text.
   */
  test(
    "[CB-R01] A hidden tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectLabelFitRejectsDescription(page, "display: none");
    },
  );

  /**
   * Scenario: hold the tile descriptions to 1px tall with hidden overflow.
   * Expected: the label fit check reports the clipped text.
   */
  test(
    "[CB-R01] A clipped tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectLabelFitRejectsDescription(
        page,
        "height: 1px; overflow: hidden",
      );
    },
  );

  /**
   * Scenario: hide the tile descriptions with `visibility: hidden`.
   * Expected: the label fit check reports the hidden text.
   */
  test(
    "[CB-R01] A visibility-hidden tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectLabelFitRejectsDescription(page, "visibility: hidden");
    },
  );

  /**
   * Scenario: give the tile descriptions `opacity: 0`.
   * Expected: the label fit check reports the invisible text.
   */
  test(
    "[CB-R01] An opacity-zero tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectLabelFitRejectsDescription(page, "opacity: 0");
    },
  );

  /**
   * Scenario: color the tile descriptions `transparent`.
   * Expected: the label fit check reports the transparent text.
   */
  test(
    "[CB-R01] A transparent tile description fails the label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectLabelFitRejectsDescription(page, "color: transparent");
    },
  );
});

describe("multi-column test pattern", () => {
  test("[CB-R04] Grid labels fit in four columns without overlapping at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("multi-column");
    expect(await gridColumns(page)).toBe(4);
    await expectGridLabelsFit(page);
  });

  test("[CB-R04] The grid collapses to one column whose labels fit at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("multi-column");
    expect(await gridColumns(page)).toBe(1);
    await expectGridLabelsFit(page);
  });

  /**
   * Scenario: at 1280px, make each grid label 300px wide, wider than its
   * column.
   * Expected: the grid label fit check reports the overlapping labels.
   */
  test(
    "[CB-R04] A grid label wider than its column fails the grid label fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("multi-column");
      await page.addStyleTag({
        content: ".grid-row .usa-checkbox__label { width: 300px; }",
      });
      await expect(expectGridLabelsFit(page)).rejects.toThrow(/overlap/);
    },
  );
});

describe("consumer validation example", () => {
  /**
   * Scenario: at 320px, lengthen the hint and error message, then submit
   * with nothing selected.
   * Expected: the legend, hint, labels and error message are unclipped, do
   * not overlap and need no horizontal scrolling.
   */
  test("[CB-R05] The legend, hint and error message fit at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("validation");
    await lengthenHintAndError(page, "checkbox", longText);
    await showError(page, "checkbox");
    await expectTextBlocksFit(page, validationBlocks);
  });

  /**
   * Scenario: at 320px, apply the specified line, paragraph, letter and word
   * spacing, lengthen the hint and error message, then submit with nothing
   * selected.
   * Expected: the legend, hint, labels and error message are unclipped and do
   * not overlap.
   */
  test("[CB-R06] Text spacing keeps the legend, hint and error message readable", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("validation");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenHintAndError(page, "checkbox", longText);
    await showError(page, "checkbox");
    await expectTextBlocksFit(page, validationBlocks);
  });

  /**
   * Scenario: at 320px, stop the long error message from wrapping, then
   * submit with nothing selected.
   * Expected: the text fit check reports horizontal scrolling or text outside
   * or clipped by the viewport.
   */
  test(
    "[CB-R05] An error message that cannot wrap fails the text fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await page.setViewportSize(narrowViewport);
      await openCheckbox("validation");
      await lengthenHintAndError(page, "checkbox", longText);
      await page.addStyleTag({
        content: "#checkbox-error { white-space: nowrap !important; }",
      });
      await showError(page, "checkbox");
      await expect(expectTextBlocksFit(page, validationBlocks)).rejects.toThrow(
        /horizontal scrolling|outside|clipped/,
      );
    },
  );

  /**
   * Scenario: with text spacing applied at 320px, hold the long hint to 1.5em
   * tall with hidden overflow.
   * Expected: the text fit check reports the clipped hint.
   */
  test(
    "[CB-R06] A fixed-height hint fails the text fit check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await page.setViewportSize(narrowViewport);
      await openCheckbox("validation");
      await page.addStyleTag({
        content: `${textSpacingCss()} #checkbox-hint { height: 1.5em !important; overflow: hidden !important; }`,
      });
      await lengthenHintAndError(page, "checkbox", longText);
      await showError(page, "checkbox");
      await expect(expectTextBlocksFit(page, validationBlocks)).rejects.toThrow(
        /clipped/,
      );
    },
  );
});

describe("consumer repeated group example", () => {
  /**
   * Scenario: two groups, each with a USWDS `.usa-hint`, at 320px.
   * Expected: the legends, hints and labels are unclipped, do not overlap and
   * need no horizontal scrolling.
   */
  test("[CB-R05] The legends and group hints fit at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("repeated");
    await expectGroupHintsFit(page);
  });

  /**
   * Scenario: the specified text spacing on both groups at 320px.
   * Expected: the legends, hints and labels are unclipped and do not overlap.
   */
  test("[CB-R06] Text spacing keeps the legends and group hints readable", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCheckbox("repeated");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectGroupHintsFit(page);
  });
});

describe("right-to-left default variant", () => {
  /**
   * Scenario: the shipped checkbox group in a `dir="rtl"` document at 320px.
   * Expected: every label fits the viewport with no horizontal scrolling.
   */
  test(
    "[CB-R07] Labels fit at 320px",
    { tags: ["CB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openCheckbox }) => {
      await openRightToLeft(page, openCheckbox, "default", {
        viewport: narrowViewport,
      });
      await expectCheckboxLabelsFit(page);
    },
  );

  test("[CB-R07] Checkbox indicators stay clear of their label text at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await openRightToLeft(page, openCheckbox, "default", {
      viewport: narrowViewport,
    });
    await expectIndicatorsClearOfText(page);
  });

  /**
   * Scenario: in the right-to-left group at 320px, remove the label padding
   * that makes room for the indicator.
   * Expected: the overlap check reports an indicator over its label text.
   */
  test(
    "[CB-R07] An indicator drawn over its label text fails the overlap check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openRightToLeft(page, openCheckbox, "default", {
        viewport: narrowViewport,
      });
      await page.addStyleTag({
        content: ".usa-checkbox__label { padding-left: 0 !important; }",
      });
      await expect(expectIndicatorsClearOfText(page)).rejects.toThrow(
        "indicator overlaps",
      );
    },
  );
});

describe("right-to-left tile variant", () => {
  /**
   * Scenario: tile checkboxes in a `dir="rtl"` document at 320px.
   * Expected: every label fits the viewport with no horizontal scrolling.
   */
  test(
    "[CB-R07] Labels fit at 320px",
    { tags: ["CB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openCheckbox }) => {
      await openRightToLeft(page, openCheckbox, "tile", {
        viewport: narrowViewport,
      });
      await expectCheckboxLabelsFit(page);
    },
  );

  test("[CB-R07] Checkbox indicators stay clear of their label text at 320px", async ({
    page,
    openCheckbox,
  }) => {
    await openRightToLeft(page, openCheckbox, "tile", {
      viewport: narrowViewport,
    });
    await expectIndicatorsClearOfText(page);
  });
});
