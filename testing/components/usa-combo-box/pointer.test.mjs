import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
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

describe("default variant", () => {
  test("[CX-P01] The input, toggle, clear button and options are at least 24px", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox();
    await selectFirst(page);
    await toggle(page).click();
    for (const control of [input(page), toggle(page), clear(page)])
      await expectTargetSizeMinimum(control, { spacing: false });
    const options = list(page).locator(".usa-combo-box__list-option");
    const measured = await expectTargetSizeMinimum(options, {
      spacing: false,
    });
    expect(measured).toHaveLength(await options.count());
  });

  test("[CX-P02] The toggle opens the list only when the mouse is released on it", async ({
    page,
    openComboBox,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("");
      expect(await list(page).isVisible()).toBe(false);
    };
    await openComboBox("default");
    await pressAndRelease(page, toggle(page), true, pending);
    expect(await list(page).isVisible()).toBe(false);
    await pressAndRelease(page, toggle(page), false, pending);
    expect(await list(page).isVisible()).toBe(true);
  });

  test("[CX-P02] An option commits only when the mouse is released on it", async ({
    page,
    openComboBox,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("");
      expect(await list(page).isVisible()).toBe(true);
    };
    await openComboBox("default");
    await input(page).click();
    await expectPopup(page, true);
    await pressAndRelease(page, option(page, "Apple"), true, pending);
    expect(await select(page).inputValue()).toBe("");
    await input(page).click();
    await expectPopup(page, true);
    await pressAndRelease(page, option(page, "Apple"), false, pending);
    expect(await select(page).inputValue()).toBe("apple");
  });
});

describe("preset configuration", () => {
  test("[CX-P02] The clear button removes the value only when the mouse is released on it", async ({
    page,
    openComboBox,
  }) => {
    const pending = async () => {
      expect(await select(page).inputValue()).toBe("blackberry");
      expect(await list(page).isVisible()).toBe(false);
    };
    await openComboBox("preset");
    await pressAndRelease(page, clear(page), true, pending);
    expect(await select(page).inputValue()).toBe("blackberry");
    await pressAndRelease(page, clear(page), false, pending);
    expect(await select(page).inputValue()).toBe("");
  });
});
