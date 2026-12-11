import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import {
  expectTargetSizeMinimum,
  measureTargets,
} from "#support/target-size.mjs";
import {
  clear,
  expectPopup,
  input,
  list,
  option,
  select,
  selectFirst,
  toggle,
} from "#components/usa-combo-box/assertions.mjs";

/**
 * With a time chosen and the list open, the toggle, clear button and each of
 * the `count` listed times are at least 24px.
 */
async function expectTargetsMeetMinimum(page, count) {
  await selectFirst(page, { before: "#before-time-picker" });
  await toggle(page).click();
  await expectPopup(page, true);
  for (const control of [toggle(page), clear(page)])
    await expectTargetSizeMinimum(control, { spacing: false });
  const options = list(page).locator(".usa-combo-box__list-option");
  expect(await options.count()).toBe(count);
  const measured = await expectTargetSizeMinimum(options, { spacing: false });
  expect(measured).toHaveLength(count);
}

describe("default variant", () => {
  test("[TP-P01] The toggle, clear button and times are at least 24px", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectTargetsMeetMinimum(page, 48);
  });

  /**
   * Scenario: choose the first time so the clear button appears, then
   * hit-test the 160px wide input.
   * Expected: the input holds an uncovered 24px square left of the buttons.
   * The shared size check would also fail the covered center, which the
   * README notes, so this reads the square measurement alone.
   */
  test("[TP-P01] The input keeps an uncovered 24px target beside the buttons", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await selectFirst(page, { before: "#before-time-picker" });
    const [measurement] = await measureTargets(input(page));
    expect(
      measurement,
      "Input must be a visible, enabled target",
    ).toBeDefined();
    expect(
      measurement.holdsSquare,
      `${measurement.name} must hold an uncovered 24x24 square`,
    ).toBe(true);
  });

  test("[TP-P02] The toggle opens the list only when the mouse is released on it", async ({
    page,
    openTimePicker,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("");
      expect(await list(page).isVisible()).toBe(false);
    };
    await openTimePicker("default");
    await pressAndRelease(page, toggle(page), true, pending);
    expect(await list(page).isVisible()).toBe(false);
    await pressAndRelease(page, toggle(page), false, pending);
    expect(await list(page).isVisible()).toBe(true);
  });

  test("[TP-P02] A time commits only when the mouse is released on it", async ({
    page,
    openTimePicker,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("");
      expect(await list(page).isVisible()).toBe(true);
    };
    await openTimePicker("default");
    await input(page).click();
    await expectPopup(page, true);
    await pressAndRelease(page, option(page, "12:00am"), true, pending);
    expect(await select(page).inputValue()).toBe("");
    await input(page).click();
    await expectPopup(page, true);
    await pressAndRelease(page, option(page, "12:00am"), false, pending);
    expect(await select(page).inputValue()).toBe("00:00");
  });
});

describe("limits configuration", () => {
  test("[TP-P01] The toggle, clear button and allowed times are at least 24px", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await expectTargetsMeetMinimum(page, 33);
  });
});

describe("default value variant", () => {
  test("[TP-P02] The clear button removes the time only when the mouse is released on it", async ({
    page,
    openTimePicker,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("13:00");
      expect(await list(page).isVisible()).toBe(false);
    };
    await openTimePicker("default-value");
    await pressAndRelease(page, clear(page), true, pending);
    expect(await select(page).inputValue()).toBe("13:00");
    await pressAndRelease(page, clear(page), false, pending);
    expect(await select(page).inputValue()).toBe("");
  });
});
