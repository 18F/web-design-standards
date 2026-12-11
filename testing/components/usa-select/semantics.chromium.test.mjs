import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { clickCenter } from "#support/pointer.mjs";
import { test, expect } from "#components/usa-select/browser.mjs";
import {
  chosen,
  selectId,
  selectLocator,
  selectState,
} from "#components/usa-select/select.mjs";

/**
 * Chromium's accessibility tree, which screen readers read, holds the select
 * as a focusable combo box with a popup, expanded only when `expanded`.
 */
async function expectTreeCombobox(page, expanded) {
  expect(await axProperties(page, `#${selectId}`)).toMatchObject({
    ignored: false,
    role: "combobox",
    focusable: true,
    hasPopup: "menu",
    expanded,
  });
}

describe("default variant", () => {
  /**
   * A click opens the options popup on Linux and macOS, and a click at the
   * page corner closes it without changing the choice. Popup keys follow the
   * platform key map; see "Native key map" in the README.
   */
  test("[SL-S08] The accessibility tree exposes the combo box as collapsed, then expanded while its options are open", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectTreeCombobox(page, false);
    await clickCenter(page, selectLocator(page));
    await expectTreeCombobox(page, true);
    await page.mouse.click(1, 1);
    await expectTreeCombobox(page, false);
    expect(await selectState(page)).toEqual(await chosen(page, 0));
  });

  /**
   * Scenario: the select is marked aria-hidden, so Chromium leaves it out of
   * the accessibility tree.
   * Expected: the tree exposure check rejects the ignored select.
   */
  test(
    "[SL-S08] A select hidden from the accessibility tree fails the tree exposure check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page
        .locator(`#${selectId}`)
        .evaluate((element) => element.setAttribute("aria-hidden", "true"));
      await expect(expectTreeCombobox(page, false)).rejects.toThrow(
        /expected \{ ignored: true/,
      );
    },
  );
});

describe("multiple variant", () => {
  test("[SL-S08] The accessibility tree exposes a list box that allows several choices", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    expect(await axProperties(page, `#${selectId}`)).toMatchObject({
      ignored: false,
      role: "listbox",
      focusable: true,
      multiselectable: true,
    });
  });
});

describe("disabled variant", () => {
  test("[SL-S08] The accessibility tree exposes the combo box as disabled", async ({
    page,
    openSelect,
  }) => {
    await openSelect("disabled");
    expect(await axProperties(page, `#${selectId}`)).toMatchObject({
      ignored: false,
      role: "combobox",
      disabled: true,
    });
  });
});

describe("aria-disabled variant", () => {
  test("[SL-S08] The accessibility tree exposes the combo box as disabled and still focusable", async ({
    page,
    openSelect,
  }) => {
    await openSelect("aria-disabled");
    expect(await axProperties(page, `#${selectId}`)).toMatchObject({
      ignored: false,
      role: "combobox",
      disabled: true,
      focusable: true,
    });
  });
});
