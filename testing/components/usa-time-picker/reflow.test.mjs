import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  expectFocusNotObscured,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import {
  enterOptions,
  expectCommitted,
  focusClear,
  input,
  scrollOptions,
} from "#components/usa-combo-box/assertions.mjs";
import {
  chooseTime,
  expectTimePickerContentFits,
  focusTimePicker,
} from "#components/usa-time-picker/assertions.mjs";

/**
 * Opens the list, scrolls it and commits the focused time, checking that
 * content fits and the scrolled time stays visible.
 */
async function expectScrolledChoiceFits(page) {
  await focusTimePicker(page);
  await enterOptions(page);
  await expectTimePickerContentFits(page);
  const focused = await scrollOptions(page);
  await expectTimePickerContentFits(page);
  await expectFocusNotObscured(page, focused);
  await page.keyboard.press("Enter");
  expect(await input(page).inputValue()).not.toBe("");
}

async function openLongAt320(page, openTimePicker, variant) {
  await page.setViewportSize(narrowViewport);
  await openTimePicker(variant, { long: 1 });
}

describe("default variant with long content at 320px", () => {
  test("[TP-R01] The label, hint and times fit and keyboard choice of a scrolled time works", async ({
    page,
    openTimePicker,
  }) => {
    await openLongAt320(page, openTimePicker, "default");
    await expectTimePickerContentFits(page);
    await expectScrolledChoiceFits(page);
  });

  test("[TP-R02] Text spacing keeps the label, hint and times readable while choosing and clearing", async ({
    page,
    openTimePicker,
  }) => {
    await openLongAt320(page, openTimePicker, "default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTimePickerContentFits(page);
    await expectScrolledChoiceFits(page);
    await expectTimePickerContentFits(page);
    await focusClear(page);
    await page.keyboard.press("Enter");
    expect(await input(page).inputValue()).toBe("");
    await expectTimePickerContentFits(page);
  });

  /**
   * Scenario: at 320px with long content, open the list, then give the first
   * time long text that cannot wrap.
   * Expected: the content fit check fails because text leaves the option.
   */
  test(
    "[TP-R01] An overflowing time fails the content fit check",
    { tags: ["control"] },
    async ({ page, openTimePicker }) => {
      await openLongAt320(page, openTimePicker, "default");
      await focusTimePicker(page);
      const first = await enterOptions(page);
      await expectTimePickerContentFits(page);
      await first.evaluate((element) => {
        element.textContent =
          "12:00am, the first appointment of the day at the regional passport office";
        element.style.whiteSpace = "nowrap";
      });
      await expect(expectTimePickerContentFits(page)).rejects.toThrow(
        "Text leaves usa-combo-box__list-option",
      );
    },
  );

  /**
   * Scenario: with long content, open the list and clip each time to 1px of
   * height.
   * Expected: the content fit check fails because text leaves its option.
   */
  test(
    "[TP-R01] A vertically clipped time fails the content fit check",
    { tags: ["control"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default", { long: 1 });
      await focusTimePicker(page);
      await enterOptions(page);
      await page.addStyleTag({
        content:
          ".usa-combo-box__list-option { max-height: 1px !important; overflow: hidden !important; }",
      });
      await expect(expectTimePickerContentFits(page)).rejects.toThrow(
        "Text leaves",
      );
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: hide the label with display: none, then, on a fresh page, make
   * the hint fully transparent.
   * Expected: the content fit check fails for the label without a box and for
   * the hidden hint.
   */
  test(
    "[TP-R01] A hidden label or transparent hint fails the content fit check",
    { tags: ["control"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default");
      await page.addStyleTag({
        content: "#time-picker-example label { display: none !important; }",
      });
      await expect(expectTimePickerContentFits(page)).rejects.toThrow(
        "Text has no box",
      );
      await openTimePicker("default");
      await page.addStyleTag({
        content: "#appointment-time-hint { opacity: 0 !important; }",
      });
      await expect(expectTimePickerContentFits(page)).rejects.toThrow(
        "Text is hidden",
      );
    },
  );

  /**
   * Scenario: clip the example container, an ancestor outside the list, to
   * 1px of height with overflow hidden.
   * Expected: the content fit check fails because text is clipped vertically.
   */
  test(
    "[TP-R01] Text clipped by a container outside the list fails the content fit check",
    { tags: ["control"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default");
      await page.addStyleTag({
        content:
          "#time-picker-example { max-height: 1px !important; overflow: hidden !important; }",
      });
      await expect(expectTimePickerContentFits(page)).rejects.toThrow(
        "Text clipped vertically",
      );
    },
  );
});

describe("consumer validation example with long content at 320px", () => {
  test("[TP-R02-error] Text spacing keeps the error readable through its correction", async ({
    page,
    openTimePicker,
  }) => {
    await openLongAt320(page, openTimePicker, "validation");
    await page.addStyleTag({ content: textSpacingCss() });
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    const error = page.locator("#appointment-time-error");
    expect(await error.isVisible()).toBe(true);
    expect(await error.innerText()).toBe(
      "Select an appointment time from the list before continuing.",
    );
    expect(await input(page).getAttribute("aria-invalid")).toBe("true");
    expect(await isFocused(input(page))).toBe(true);
    await expectTimePickerContentFits(page);
    // Hovering an option highlights it, so the pointer leaves the Continue
    // button before the list opens over it.
    await page.mouse.move(0, 0);
    await chooseTime(page, "11:30p", "11:30pm");
    await expectCommitted(page, "23:30", "11:30pm");
    expect(await error.isVisible()).toBe(false);
    expect(await input(page).getAttribute("aria-invalid")).toBeNull();
    await expectTimePickerContentFits(page);
  });
});
