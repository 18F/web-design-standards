import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  affix,
  after,
  card,
  errorCard,
  input,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/**
 * Each field in `fields`, past the affix painted over its edge, holds an
 * uncovered 24 by 24 px square.
 */
async function expectFieldTargetsMeetMinimumSize(page, fields) {
  const inputs = page.locator(".usa-input-group input");
  expect(await inputs.evaluateAll((all) => all.map(({ id }) => id))).toEqual(
    fields.map(({ id }) => id),
  );
  const targets = await expectTargetSizeMinimum(inputs, { spacing: false });
  expect(targets).toHaveLength(fields.length);
}

/**
 * Pressing the mouse on the middle of the field and releasing it away from
 * the field only moves focus to the field: nothing is typed on press or
 * release.
 */
async function expectPressOnFieldOnlyFocuses(page, field) {
  const value = () => input(page, field).inputValue();
  await pressAndRelease(page, input(page, field), true, async () =>
    expect(await value(), "Field value on press").toBe(""),
  );
  expect(
    await isFocused(input(page, field)),
    "The field must have focus after the press",
  ).toBe(true);
  expect(await value(), "Field value on release").toBe("");
}

/**
 * Pressing the mouse on the prefix icon or suffix and releasing it away from
 * the field types nothing, on press or on release, and at most moves focus to
 * the field: focus stays on the page, as the shipped affix leaves it, or a
 * press that reaches the field only focuses it. The suffix box has no
 * height, but the middle of its top edge falls on its text, which overflows
 * the box.
 */
async function expectPressOnAffixTypesNothing(page, field) {
  const value = () => input(page, field).inputValue();
  await pressAndRelease(page, affix(page, field), true, async () =>
    expect(await value(), "Field value on press").toBe(""),
  );
  expect(await value(), "Field value on release").toBe("");
  const focused = await page.evaluate(() => {
    const active = document.activeElement;
    return active === document.body
      ? "body"
      : `${active.tagName.toLowerCase()}#${active.id}`;
  });
  expect(
    ["body", `input#${field.id}`],
    "Focus after the press must stay on the page or move to the field",
  ).toContain(focused);
}

describe("prefix variant", () => {
  test("[PS-P01] Each field is at least 24px and uncovered", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectFieldTargetsMeetMinimumSize(page, [card, errorCard]);
  });

  test("[PS-P02] Pressing the field and releasing elsewhere only moves focus to the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectPressOnFieldOnlyFocuses(page, card);
  });

  test("[PS-P03] Pressing the prefix icon and releasing elsewhere types nothing", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectPressOnAffixTypesNothing(page, card);
  });
});

describe("suffix variant", () => {
  test("[PS-P01] The field is at least 24px and uncovered", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectFieldTargetsMeetMinimumSize(page, [weight]);
  });

  test("[PS-P02] Pressing the field and releasing elsewhere only moves focus to the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectPressOnFieldOnlyFocuses(page, weight);
  });

  test("[PS-P03] Pressing the suffix and releasing elsewhere types nothing", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectPressOnAffixTypesNothing(page, weight);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the weight field is forced to 20px tall.
   * Expected: the target size check rejects the field for holding no
   * uncovered 24 by 24 square.
   */
  test(
    "[PS-P01] A field shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: `#${weight.id} { height: 20px !important; min-height: 0 !important; }`,
      });
      await expect(
        expectFieldTargetsMeetMinimumSize(page, [weight]),
      ).rejects.toThrow(
        /input#example-input-suffix.* holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the card number field types "4" on mouse down.
   * Expected: the pointer cancellation check rejects the value typed on press.
   */
  test(
    "[PS-P02] A field that types on mouse down fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await input(page, card).evaluate((element) =>
        element.addEventListener("mousedown", () => {
          element.value = "4";
        }),
      );
      await expect(expectPressOnFieldOnlyFocuses(page, card)).rejects.toThrow(
        "Field value on press",
      );
    },
  );

  /**
   * Scenario: the prefix stretches over the whole card number group, so a
   * press on the middle of the field lands on the prefix.
   * Expected: the pointer cancellation check rejects a press that leaves the
   * field unfocused.
   */
  test(
    "[PS-P02] A prefix that covers the field fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({
        content: ".usa-input-prefix { inset: 0; z-index: 1; }",
      });
      await expect(expectPressOnFieldOnlyFocuses(page, card)).rejects.toThrow(
        "The field must have focus after the press",
      );
    },
  );

  /**
   * Scenario: the suffix focuses the weight field and types "1" into it on
   * mouse down.
   * Expected: the affix press check rejects the value typed on press.
   */
  test(
    "[PS-P03] A suffix that types on mouse down fails the affix press check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await affix(page, weight).evaluate((suffix) =>
        suffix.addEventListener("mousedown", (event) => {
          event.preventDefault();
          const field = suffix.parentElement.querySelector("input");
          field.focus();
          field.value = "1";
        }),
      );
      await expect(
        expectPressOnAffixTypesNothing(page, weight),
      ).rejects.toThrow("Field value on press");
    },
  );

  /**
   * Scenario: the suffix moves focus to the "After input groups" button on
   * mouse down.
   * Expected: the affix press check rejects focus that leaves for another
   * control instead of staying on the page or moving to the field.
   */
  test(
    "[PS-P03] A suffix that moves focus to another control fails the affix press check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await affix(page, weight).evaluate(
        (suffix, id) =>
          suffix.addEventListener("mousedown", (event) => {
            event.preventDefault();
            document.getElementById(id).focus();
          }),
        after,
      );
      await expect(
        expectPressOnAffixTypesNothing(page, weight),
      ).rejects.toThrow(
        "Focus after the press must stay on the page or move to the field",
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the weight field is forced to exactly 24px tall.
   * Expected: the target size check accepts the field, which still holds an
   * uncovered 24 by 24 square.
   */
  test(
    "[PS-P01] A field exactly 24px tall passes the target size check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: `#${weight.id} { height: 24px !important; min-height: 0 !important; }`,
      });
      await expectFieldTargetsMeetMinimumSize(page, [weight]);
    },
  );

  /**
   * Scenario: the suffix ignores pointer events, so a press on it lands on
   * the weight field underneath and focuses it.
   * Expected: the affix press check accepts a press that only focuses the
   * field and types nothing.
   */
  test(
    "[PS-P03] A suffix that passes the press to the field passes the affix press check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: ".usa-input-suffix { pointer-events: none; }",
      });
      await expectPressOnAffixTypesNothing(page, weight);
      await expectFocus(page, weight.id);
    },
  );
});
