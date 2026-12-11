import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  countState,
  input,
  textarea,
  waitForLiveRegions,
} from "#components/usa-character-count/count.mjs";

/**
 * The pointer reaches each enabled field at its center, and each holds an
 * uncovered 24 by 24 px square.
 */
async function expectFieldTargetsMeetMinimumSize(page) {
  const fields = page.locator(".usa-character-count__field");
  expect(await fields.evaluateAll((all) => all.map(({ id }) => id))).toEqual([
    input.id,
    textarea.id,
  ]);
  const targets = await expectTargetSizeMinimum(fields, { spacing: false });
  expect(targets).toHaveLength(2);
}

async function fieldCenter(page, field) {
  const box = await page.locator(`#${field.id}`).boundingBox();
  expect(box).not.toBeNull();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Pressing the mouse on a field and releasing it away from the field only
 * moves focus there. The press types, clears and submits nothing, and the
 * count keeps its allowance.
 */
async function expectPressAndMoveOffOnlyFocuses(page, field) {
  await waitForLiveRegions(page);
  const before = await countState(page, field);
  const { x, y } = await fieldCenter(page, field);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await expectFocus(page, field.id);
  expect(await countState(page, field)).toEqual(before);
  expect(await page.locator(`#${field.id}`).inputValue()).toBe("");
}

describe("default variant", () => {
  test("[CC-P01] Both fields are at least 24px and uncovered", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectFieldTargetsMeetMinimumSize(page);
  });

  /**
   * Scenario: the input is forced to 20px tall.
   * Expected: the target size check rejects the input for holding no
   * uncovered 24 by 24 square.
   */
  test(
    "[CC-P01] A field shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content: `#${input.id} { height: 20px !important; min-height: 0 !important; }`,
      });
      await expect(expectFieldTargetsMeetMinimumSize(page)).rejects.toThrow(
        /input#with-hint-input.* holds no uncovered 24x24 square/,
      );
    },
  );

  test("[CC-P02] Pressing the input and releasing elsewhere only moves focus", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectPressAndMoveOffOnlyFocuses(page, input);
  });

  test("[CC-P02] Pressing the textarea and releasing elsewhere only moves focus", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectPressAndMoveOffOnlyFocuses(page, textarea);
  });

  /**
   * Scenario: the input types "x" on mouse down.
   * Expected: the pointer cancellation check rejects the changed count after
   * the press is released away from the field.
   */
  test(
    "[CC-P02] A field that types on mouse down fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.locator(`#${input.id}`).evaluate((element) =>
        element.addEventListener("mousedown", () => {
          element.value = "x";
          element.dispatchEvent(new Event("input", { bubbles: true }));
        }),
      );
      await expect(
        expectPressAndMoveOffOnlyFocuses(page, input),
      ).rejects.toThrow(/to deeply equal/);
    },
  );
});
