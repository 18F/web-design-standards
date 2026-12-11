import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  input,
  showcase,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/**
 * The example holds exactly the fields not disabled among `fields`, the
 * pointer reaches each at its center and each holds an uncovered 24 by 24 px
 * square.
 */
async function expectFieldTargetsMeetMinimumSize(page, fields) {
  const enabled = fields.filter(({ disabled }) => !disabled);
  const targets = await expectTargetSizeMinimum(
    page.locator("#text-input-example").locator(".usa-input, .usa-textarea"),
    { spacing: false },
  );
  expect(
    targets.map(({ name }) => name.match(/#([\w-]+)/)[1]),
    "Measured fields",
  ).toEqual(enabled.map(({ id }) => id));
}

/**
 * Pressing the mouse on the field and releasing it away from the field only
 * moves focus there: nothing is typed on press or release.
 */
async function expectPressAndMoveOffOnlyFocuses(page, field) {
  const element = page.locator(`#${field.id}`);
  await pressAndRelease(page, element, true, async () =>
    expect(await element.inputValue(), "Field value on press").toBe(""),
  );
  expect(await isFocused(element), `${field.id} focused after the press`).toBe(
    true,
  );
  expect(await element.inputValue(), "Field value on release").toBe("");
}

describe("default variant", () => {
  test("[TI-P01] Both fields are at least 24px and uncovered", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectFieldTargetsMeetMinimumSize(page, [input, textarea]);
  });

  test("[TI-P02] Pressing the input and releasing elsewhere only moves focus to it", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectPressAndMoveOffOnlyFocuses(page, input);
  });

  test("[TI-P02] Pressing the textarea and releasing elsewhere only moves focus to it", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectPressAndMoveOffOnlyFocuses(page, textarea);
  });
});

describe("error variant", () => {
  test("[TI-P01] Both fields are at least 24px and uncovered", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectFieldTargetsMeetMinimumSize(page, [input, textarea]);
  });
});

describe("aria-disabled variant", () => {
  test("[TI-P01] Both fields are at least 24px and uncovered", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectFieldTargetsMeetMinimumSize(page, [input, textarea]);
  });
});

describe("showcase variant", () => {
  test("[TI-P01] Every field not disabled is at least 24px and uncovered", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectFieldTargetsMeetMinimumSize(page, showcase);
  });
});

describe("width-2xs configuration", () => {
  test("[TI-P01] Both narrow fields are at least 24px and uncovered", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("width-2xs");
    await expectFieldTargetsMeetMinimumSize(page, [input, textarea]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the input is forced to 20px tall.
   * Expected: the target size check rejects the input for holding no
   * uncovered 24 by 24 square.
   */
  test(
    "[TI-P01] A field shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      await page.addStyleTag({
        content: `#${input.id} { height: 20px !important; min-height: 0 !important; }`,
      });
      await expect(
        expectFieldTargetsMeetMinimumSize(page, [input, textarea]),
      ).rejects.toThrow(
        /input#input-type-text.* holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the input types "x" on mouse down.
   * Expected: the pointer cancellation check rejects the value typed on press.
   */
  test(
    "[TI-P02] A field that types on mouse down fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      await page.locator(`#${input.id}`).evaluate((element) =>
        element.addEventListener("mousedown", () => {
          element.value = "x";
        }),
      );
      await expect(
        expectPressAndMoveOffOnlyFocuses(page, input),
      ).rejects.toThrow("Field value on press");
    },
  );
});
