import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import {
  contrast,
  expectBorderContrast,
  expectFocusRingPainted,
  expectInputTextContrast,
  expectTextContrast,
  lightnessDifferenceMinimum,
  solidColors,
} from "#support/color.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectFocusNotObscured } from "#support/layout.mjs";
import {
  clear,
  enterOptions,
  focusClear,
  focusInput,
  input,
  list,
  scrollOptions,
  selectFirst,
  toggle,
} from "#components/usa-combo-box/assertions.mjs";
import { expectIconPaint } from "#components/usa-combo-box/paint.mjs";

const label = (page) => page.locator("#combo-box-example label").first();
const options = (page) => list(page).locator(".usa-combo-box__list-option");
const svgUrl = (body) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">${body}</svg>`,
  )}")`;
const bar = '<path d="M4 10h16v4H4z"/>';

async function forceColors(page) {
  await page.emulateMedia({ forcedColors: "active" });
  await expectForcedColorsApplied(page);
}

/**
 * Label, entered value, every visible option, hovered and focused options, the
 * committed value and the no-results message have at least 4.5:1 contrast.
 */
async function expectInteractionContrast(page) {
  await expectTextContrast(label(page));
  await focusInput(page);
  await expectInputTextContrast(input(page));
  await enterOptions(page);
  for (const item of await options(page).all())
    if (await item.isVisible()) await expectTextContrast(item);
  await options(page).nth(1).hover();
  await expectTextContrast(options(page).nth(1));
  await expectTextContrast(
    list(page).locator(".usa-combo-box__list-option--focused"),
  );
  await page.keyboard.press("Enter");
  await expectInputTextContrast(input(page));
  await input(page).fill("zzzzzz-no-fruit");
  await expectTextContrast(
    page.locator(".usa-combo-box__list-option--no-results").first(),
  );
}

async function expectAriaDisabledFocus(page, value) {
  expect(await input(page).getAttribute("aria-disabled")).toBe("true");
  expect(await input(page).inputValue()).toBe(value);
  await focusInput(page);
  await expectFocusRingPainted(page, input(page));
}

describe("default variant", () => {
  test("[CX-V01] The input, first option, scrolled option and clear button show keyboard focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox();
    await focusInput(page);
    await expectFocusRingPainted(page, input(page));
    await expectFocusRingPainted(page, await enterOptions(page));
    await expectFocusRingPainted(page, await scrollOptions(page));
    await page.keyboard.press("Enter");
    await focusClear(page);
    await expectFocusRingPainted(page, clear(page));
  });

  test("[CX-V02] Text has at least 4.5:1 contrast in every state", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox();
    await expectInteractionContrast(page);
  });

  test("[CX-V03] The input boundary, toggle chevron and clear X have at least 3:1 contrast", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox();
    await expectBorderContrast(input(page));
    await expectIconPaint(page, toggle(page));
    await selectFirst(page);
    await page.locator("#before-combo-box").focus();
    await expectIconPaint(page, clear(page));
  });

  /**
   * Scenario: emulate forced colors, open the default combo box, Tab into the
   * input, open the list with ArrowDown, choose with Enter, then Tab to the
   * clear button.
   * Expected: the chevron and clear X stay painted, and the input, focused
   * option and clear button each show a painted focus ring.
   */
  test(
    "[CX-V05] Forced colors keep icons and keyboard focus painted",
    { tags: ["CX-CLEAR-FOCUS-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openComboBox }) => {
      await forceColors(page);
      await openComboBox();
      await expectIconPaint(page, toggle(page));
      await focusInput(page);
      await expectFocusRingPainted(page, input(page));
      await expectFocusRingPainted(page, await enterOptions(page));
      await page.keyboard.press("Enter");
      await expectIconPaint(page, clear(page));
      await focusClear(page);
      await expectFocusRingPainted(page, clear(page));
    },
  );

  /**
   * Scenario: emulate forced colors, open the default combo box, check the
   * chevron, choose the first option, then move focus away and check the
   * clear X.
   * Expected: both icon masks still paint a visible chevron and X.
   */
  test(
    "[CX-V05-icons] Forced colors keep both icon masks painted",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openComboBox }) => {
      await forceColors(page);
      await openComboBox();
      await expectIconPaint(page, toggle(page));
      await selectFirst(page);
      await page.locator("#before-combo-box").focus();
      await expectIconPaint(page, clear(page));
    },
  );

  /**
   * Scenario: choose the first option, set outline: none on the focused
   * clear button with CSS, then Tab to it.
   * Expected: the focus paint check fails because no focus ring is painted.
   */
  test(
    "[CX-V01] A clear button without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await selectFirst(page);
      await page.addStyleTag({
        content:
          ".usa-combo-box__clear-input:focus { outline: none !important; }",
      });
      await focusClear(page);
      await expect(expectFocusRingPainted(page, clear(page))).rejects.toThrow(
        "Focused control must paint a focus ring",
      );
    },
  );

  /**
   * Scenario: give the focused input a 1px solid USWDS blue outline, then Tab
   * into it.
   * Expected: the focus paint check passes.
   */
  test(
    "[CX-V01] A visible one-pixel focus ring passes the focus paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await page.addStyleTag({
        content:
          ".usa-combo-box__input:focus { outline: 1px solid #005ea2 !important; }",
      });
      await focusInput(page);
      await expectFocusRingPainted(page, input(page));
    },
  );

  /**
   * Scenario: on a fresh page for each color, give the focused input a 4px
   * transparent or white outline, then Tab into it.
   * Expected: the focus paint check fails for both because the ring does not
   * differ from its surroundings.
   */
  test(
    "[CX-V01] A transparent or background-colored focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      for (const color of ["transparent", "white"]) {
        await openComboBox();
        await page.addStyleTag({
          content: `.usa-combo-box__input:focus { outline: 4px solid ${color} !important; }`,
        });
        await focusInput(page);
        await expect(expectFocusRingPainted(page, input(page))).rejects.toThrow(
          "Focus ring must differ from its surroundings",
        );
      }
    },
  );

  /**
   * Scenario: remove the toggle's background and mask images with CSS.
   * Expected: the icon paint check fails because the toggle has no SVG icon.
   */
  test(
    "[CX-V03] A toggle without its icon image fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await page.addStyleTag({
        content:
          ".usa-combo-box__toggle-list { background-image: none !important; mask-image: none !important; }",
      });
      await expect(expectIconPaint(page, toggle(page))).rejects.toThrow(
        "Icon must be a real SVG image or mask",
      );
    },
  );

  /**
   * Scenario: replace the toggle's background image with an empty SVG.
   * Expected: the icon paint check fails because no symbol is painted.
   */
  test(
    "[CX-V03] An empty SVG toggle icon fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await page.addStyleTag({
        content: `.usa-combo-box__toggle-list { background-image: ${svgUrl("")} !important; }`,
      });
      await expect(expectIconPaint(page, toggle(page))).rejects.toThrow(
        "Icon pixels must form a visible symbol",
      );
    },
  );

  /**
   * Scenario: replace the toggle's chevron with the same path filled light
   * gray, rgb(221, 221, 221).
   * Expected: the icon paint check fails because the chevron has too little
   * contrast.
   */
  test(
    "[CX-V03] A light gray chevron fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      const chevron =
        '<path fill="rgb(221, 221, 221)" d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z"/>';
      await page.addStyleTag({
        content: `.usa-combo-box__toggle-list { background-image: ${svgUrl(chevron)} !important; }`,
      });
      await expect(expectIconPaint(page, toggle(page))).rejects.toThrow(
        "Composite icon color must have at least 3:1 contrast",
      );
    },
  );

  /**
   * Scenario: choose the first option, move focus away, then replace both the
   * toggle chevron and the clear X with a solid horizontal bar.
   * Expected: the icon paint check fails for the toggle, which is not a
   * downward chevron, and for the clear button, which is not an X.
   */
  test(
    "[CX-V03] A solid bar in place of each icon fails the icon paint check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await selectFirst(page);
      await page.locator("#before-combo-box").focus();
      await page.addStyleTag({
        content: `.usa-combo-box__toggle-list, .usa-combo-box__clear-input { background-image: ${svgUrl(bar)} !important; }`,
      });
      await expect(expectIconPaint(page, toggle(page))).rejects.toThrow(
        "Icon pixels must form a downward chevron",
      );
      await expect(expectIconPaint(page, clear(page))).rejects.toThrow(
        "Icon pixels must form a clear X",
      );
    },
  );

  /**
   * Scenario: keep the input's border color but clip its top pixel row with
   * clip-path.
   * Expected: the boundary check fails because the top boundary is not
   * painted.
   */
  test(
    "[CX-V03] A border color with no painted stroke fails the boundary check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox();
      await page.addStyleTag({
        content:
          ".usa-combo-box__input { clip-path: inset(1px 0 0 0) !important; }",
      });
      await expect(expectBorderContrast(input(page))).rejects.toThrow(
        "must paint its top boundary",
      );
    },
  );
});

describe("placeholder configuration", () => {
  /**
   * Scenario: open the placeholder configuration, then focus the input, open
   * the list, hover and focus options, choose one and type a query with no
   * results.
   * Expected: the visible placeholder, after its color and opacity, has at
   * least 4.5:1 contrast against the input, as do the label, entered value,
   * options, committed value and no-results message.
   */
  test(
    "[CX-V02] Placeholder and text have at least 4.5:1 contrast in every state",
    { tags: ["CX-PLACEHOLDER-CONTRAST"] },
    async ({ page, openComboBox }) => {
      await openComboBox("placeholder");
      await expectInputTextContrast(input(page), true);
      await expectInteractionContrast(page);
    },
  );

  /**
   * Scenario: give the placeholder a near-black color at full opacity, then
   * set its opacity to 0.
   * Expected: the placeholder contrast check passes for the dark placeholder
   * and fails once it is fully transparent.
   */
  test(
    "[CX-V02] The placeholder contrast check accepts a dark placeholder and rejects it at zero opacity",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("placeholder");
      await page.addStyleTag({
        content:
          ".usa-combo-box__input::placeholder { color: rgb(27,27,27) !important; opacity: 1 !important; }",
      });
      await expectInputTextContrast(input(page), true);
      await page.addStyleTag({
        content:
          ".usa-combo-box__input::placeholder { opacity: 0 !important; }",
      });
      await expect(expectInputTextContrast(input(page), true)).rejects.toThrow(
        /\(placeholder\) must contrast at least 4\.5:1/,
      );
    },
  );
});

describe("preset configuration", () => {
  test("[CX-V02] Text has at least 4.5:1 contrast in every state", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectInputTextContrast(input(page));
    await expectInteractionContrast(page);
  });

  test("[CX-V04] The selected option differs from ordinary options in lightness", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    expect(await input(page).inputValue()).toBe("Blackberry");
    await focusInput(page);
    const active = await enterOptions(page);
    const selected = list(page).locator(
      ".usa-combo-box__list-option--selected",
    );
    expect(await selected.innerText()).toContain("Blackberry");
    const selectedColors = await solidColors(selected);
    const ordinaryColors = await solidColors(options(page).first());
    expect(
      contrast(selectedColors.background, ordinaryColors.background),
      "Selected option background lightness difference",
    ).toBeGreaterThanOrEqual(lightnessDifferenceMinimum);
    await expectTextContrast(selected);
    await expectFocusRingPainted(page, active);
  });
});

describe("consumer validation example", () => {
  test("[CX-V03] The invalid input boundary has at least 3:1 and the error text 4.5:1 contrast", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("validation");
    await page.locator('#combo-form button[type="submit"]').click();
    expect(await page.locator("#combo-error").isVisible()).toBe(true);
    expect(await input(page).getAttribute("aria-invalid")).toBe("true");
    await page.locator("#before-combo-box").focus();
    await expectBorderContrast(input(page));
    await expectTextContrast(page.locator("#combo-error"));
  });
});

describe("aria-disabled variant", () => {
  test("[CX-V01-disabled] The focusable input shows keyboard focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled");
    await expectAriaDisabledFocus(page, "");
  });

  /**
   * Scenario: emulate forced colors, open the aria-disabled combo box and
   * Tab into its empty input.
   * Expected: the input stays aria-disabled and empty, and shows a painted
   * focus ring.
   */
  test(
    "[CX-V01-disabled] Forced colors keep keyboard focus visible on the focusable input",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openComboBox }) => {
      await forceColors(page);
      await openComboBox("aria-disabled");
      await expectAriaDisabledFocus(page, "");
    },
  );
});

describe("aria-disabled preset configuration", () => {
  test("[CX-V01-disabled] The focusable input shows keyboard focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled-preset");
    await expectAriaDisabledFocus(page, "Blackberry");
  });

  /**
   * Scenario: emulate forced colors, open the aria-disabled combo box preset
   * to Blackberry and Tab into its input.
   * Expected: the input stays aria-disabled with its Blackberry value, and
   * shows a painted focus ring.
   */
  test(
    "[CX-V01-disabled] Forced colors keep keyboard focus visible on the focusable input",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openComboBox }) => {
      await forceColors(page);
      await openComboBox("aria-disabled-preset");
      await expectAriaDisabledFocus(page, "Blackberry");
    },
  );
});

describe("sticky header layout", () => {
  test("[CX-V06] The focused input, scrolled option and clear button stay visible below the sticky header", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default", { layout: "sticky" });
    await focusInput(page);
    await expectFocusNotObscured(page, input(page));
    await enterOptions(page);
    await expectFocusNotObscured(page, await scrollOptions(page));
    await page.keyboard.press("Enter");
    await focusClear(page);
    await expectFocusNotObscured(page, clear(page));
  });

  /**
   * Scenario: on the sticky header page, Tab into the input, then cover it
   * with an opaque fixed box on top of every other layer.
   * Expected: the input keeps DOM focus and the sticky header check fails
   * because the focused input is entirely obscured.
   */
  test(
    "[CX-V06] An opaque overlay over the focused input fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openComboBox }) => {
      await openComboBox("default", { layout: "sticky" });
      await focusInput(page);
      await expectFocusNotObscured(page, input(page));
      await input(page).evaluate((element) => {
        const box = element.getBoundingClientRect();
        const cover = document.createElement("div");
        Object.assign(cover.style, {
          position: "fixed",
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
          background: "black",
          zIndex: "2147483647",
        });
        document.body.append(cover);
      });
      expect(await isFocused(input(page))).toBe(true);
      await expect(expectFocusNotObscured(page, input(page))).rejects.toThrow(
        "Focused control must not be entirely obscured",
      );
    },
  );
});
