import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  expectFocusNotObscured,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import {
  enterOptions,
  expectComboContentFits,
  expectCommitted,
  expectPopup,
  focusClear,
  focusInput,
  input,
  list,
  option,
  scrollOptions,
} from "#components/usa-combo-box/assertions.mjs";

/**
 * Opens the list, scrolls it and commits the focused option, checking that
 * content fits and the scrolled option stays visible.
 */
async function expectScrolledChoiceFits(page) {
  await focusInput(page);
  await enterOptions(page);
  await expectComboContentFits(page);
  const focused = await scrollOptions(page);
  await expectComboContentFits(page);
  await expectFocusNotObscured(page, focused);
  await page.keyboard.press("Enter");
  expect(await input(page).inputValue()).not.toBe("");
}

describe("default variant with long content at 320px", () => {
  test("[CX-R01] The label and options fit and keyboard choice of a scrolled option works", async ({
    page,
    openComboBox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openComboBox("default", { long: 1 });
    await expectComboContentFits(page);
    await expectScrolledChoiceFits(page);
  });

  /**
   * Scenario: at 320px with long content, open the list and stop its options
   * from wrapping.
   * Expected: the content fit check fails.
   */
  test(
    "[CX-R01] An option that cannot wrap fails the content fit check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await page.setViewportSize(narrowViewport);
      await openComboBox("default", { long: 1 });
      await focusInput(page);
      await enterOptions(page);
      await page.addStyleTag({
        content:
          ".usa-combo-box__list-option { white-space: nowrap !important; }",
      });
      await expect(expectComboContentFits(page)).rejects.toThrow(
        "Text leaves usa-combo-box__list-option",
      );
    },
  );

  /**
   * Scenario: with long content, open the list and clip each option to 1px of
   * height.
   * Expected: the content fit check fails because text leaves its option.
   */
  test(
    "[CX-R01] A vertically clipped option fails the content fit check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("default", { long: 1 });
      await focusInput(page);
      await enterOptions(page);
      await page.addStyleTag({
        content:
          ".usa-combo-box__list-option { max-height: 1px !important; overflow: hidden !important; }",
      });
      await expect(expectComboContentFits(page)).rejects.toThrow("Text leaves");
    },
  );
});

describe("consumer hint example with long content at 320px", () => {
  test("[CX-R02] Text spacing keeps the label, hint and options readable while choosing and clearing", async ({
    page,
    openComboBox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openComboBox("hint", { long: 1 });
    await page.addStyleTag({ content: textSpacingCss() });
    await expectComboContentFits(page);
    await expectScrolledChoiceFits(page);
    await expectComboContentFits(page);
    await focusClear(page);
    await page.keyboard.press("Enter");
    expect(await input(page).inputValue()).toBe("");
    await expectComboContentFits(page);
  });

  /**
   * Scenario: hide the label with display: none, then, on a fresh page, make
   * the hint fully transparent.
   * Expected: the content fit check fails for the label without a box and for
   * the hidden hint.
   */
  test(
    "[CX-R01] A hidden label or transparent hint fails the content fit check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("hint");
      await page.addStyleTag({
        content: "#combo-box-example label { display: none !important; }",
      });
      await expect(expectComboContentFits(page)).rejects.toThrow(
        "Text has no box",
      );
      await openComboBox("hint");
      await page.addStyleTag({
        content: "#combo-hint { opacity: 0 !important; }",
      });
      await expect(expectComboContentFits(page)).rejects.toThrow(
        "Text is hidden",
      );
    },
  );

  /**
   * Scenario: clip the example container, an ancestor outside the list, to 1px
   * of height with overflow hidden.
   * Expected: the content fit check fails because text is clipped vertically.
   */
  test(
    "[CX-R01] An option clipped by a container outside the list fails the content fit check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("hint");
      await page.addStyleTag({
        content:
          "#combo-box-example { max-height: 1px !important; overflow: hidden !important; }",
      });
      await expect(expectComboContentFits(page)).rejects.toThrow(
        "Text clipped vertically",
      );
    },
  );
});

describe("consumer validation example with long content at 320px", () => {
  test("[CX-R02-error] Text spacing keeps the error readable through its correction", async ({
    page,
    openComboBox,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openComboBox("validation", { long: 1 });
    await page.addStyleTag({ content: textSpacingCss() });
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    const error = page.locator("#combo-error");
    expect(await error.isVisible()).toBe(true);
    expect(await error.innerText()).toBe(
      "Select a fruit from the list before continuing.",
    );
    expect(await input(page).getAttribute("aria-invalid")).toBe("true");
    expect(await isFocused(input(page))).toBe(true);
    await expectComboContentFits(page);
    await page.keyboard.type("yuzu");
    await expectPopup(page, true);
    await expectComboContentFits(page);
    await page.keyboard.press("ArrowDown");
    expect(await isFocused(option(page, "Yuzu"))).toBe(true);
    await page.keyboard.press("Enter");
    await expectCommitted(page, "yuzu", "Yuzu");
    expect(await error.isVisible()).toBe(false);
    expect(await input(page).getAttribute("aria-invalid")).toBeNull();
    await expectComboContentFits(page);
  });
});

describe("multiple variant", () => {
  /**
   * Scenario: open the second of four lists, then give its first option long
   * text that cannot wrap.
   * Expected: the content fit check fails because text leaves the option.
   */
  test(
    "[CX-R01] An overflowing option in the second list fails the content fit check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("multiple");
      await input(page, 1).click();
      expect(await list(page, 1).isVisible()).toBe(true);
      await expectComboContentFits(page);
      await list(page, 1)
        .locator(".usa-combo-box__list-option")
        .first()
        .evaluate((element) => {
          element.textContent =
            "A locally grown fruit packed in reusable containers and delivered alongside several other seasonal choices to every household on the route";
          element.style.whiteSpace = "nowrap";
        });
      await expect(expectComboContentFits(page)).rejects.toThrow("Text leaves");
    },
  );
});
