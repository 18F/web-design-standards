import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import { clickCenter, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  chosen,
  clickOption,
  multipleOptions,
  recordChanges,
  recordedChanges,
  selectId,
  selectLocator,
  selectState,
} from "#components/usa-select/select.mjs";

/** The select holds an uncovered 24 by 24 px square the pointer reaches. */
async function expectSelectTargetMeetsMinimumSize(page) {
  const targets = await expectTargetSizeMinimum(selectLocator(page), {
    spacing: false,
  });
  expect(targets).toHaveLength(1);
}

/**
 * Pressing the mouse on the closed select and releasing it at the page
 * corner leaves the first option chosen and fires no change event, both
 * while the button is down and after release.
 */
async function expectPressReleasedElsewhereKeepsChoice(page) {
  const first = await chosen(page, 0);
  await recordChanges(page);
  await pressAndRelease(page, selectLocator(page), true, async () => {
    expect(await selectState(page)).toEqual(first);
    expect(await recordedChanges(page)).toEqual([]);
  });
  expect(await selectState(page)).toEqual(first);
  expect(await recordedChanges(page)).toEqual([]);
}

describe("default variant", () => {
  test("[SL-P01] The select is at least 24px and uncovered", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectSelectTargetMeetsMinimumSize(page);
  });

  /**
   * Scenario: the select is forced to 20px tall.
   * Expected: the target size check rejects the select for holding no
   * uncovered 24 by 24 square.
   */
  test(
    "[SL-P01] A select shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content: "#options { height: 20px !important; }",
      });
      await expect(expectSelectTargetMeetsMinimumSize(page)).rejects.toThrow(
        /select#options.* holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * A press opens the options popup in Chromium and does nothing yet in
   * Firefox and WebKit; the choice is made in the popup, which the page
   * cannot reach.
   */
  test("[SL-P03] A press on the select released elsewhere keeps the choice", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectPressReleasedElsewhereKeepsChoice(page);
  });

  /**
   * Scenario: a script chooses Option B and fires change on mousedown.
   * Expected: the pointer cancellation check rejects the choice made while
   * the button is down.
   */
  test(
    "[SL-P03] A select that chooses on press fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await selectLocator(page).evaluate((element) =>
        element.addEventListener("mousedown", () => {
          element.selectedIndex = 2;
          element.dispatchEvent(new Event("change", { bubbles: true }));
        }),
      );
      await expect(
        expectPressReleasedElsewhereKeepsChoice(page),
      ).rejects.toThrow(/to deeply equal/);
    },
  );
});

describe("multiple variant", () => {
  /**
   * Scenario: measure each option row of the list that allows several
   * choices.
   * Expected: every row holds an uncovered 24 by 24 square or its 24px
   * circle meets no other row.
   */
  test(
    "[SL-P02] Each option in the list is at least 24px or spaced from the next",
    { tags: ["SL-OPTION-TARGET-SIZE"] },
    async ({ page, openSelect }) => {
      await openSelect("multiple");
      await expectTargetSizeMinimum(selectLocator(page).locator("option"), {
        minimumCount: multipleOptions.length,
      });
    },
  );

  test("[SL-P04] A click chooses one option, Control-click adds one and Shift-click extends to a range", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await recordChanges(page);
    await clickOption(page, 1);
    expect((await selectState(page)).selected).toEqual([1]);
    await clickOption(page, 3, ["ControlOrMeta"]);
    expect((await selectState(page)).selected).toEqual([1, 3]);
    await clickOption(page, 5, ["Shift"]);
    expect((await selectState(page)).selected).toEqual([3, 4, 5]);
    expect(await recordedChanges(page)).toEqual([[1], [1, 3], [3, 4, 5]]);
    expect(await page.evaluate(() => document.activeElement.id)).toBe(selectId);
  });
});

describe("disabled variant", () => {
  test("[SL-P05] Clicking the disabled select leaves its choice and focus unchanged", async ({
    page,
    openSelect,
  }) => {
    await openSelect("disabled");
    await recordChanges(page);
    await clickCenter(page, selectLocator(page));
    expect(await selectState(page)).toEqual(await chosen(page, 0));
    expect(await recordedChanges(page)).toEqual([]);
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe(
      "BODY",
    );
  });
});
