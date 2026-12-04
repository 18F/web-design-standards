import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import {
  chooseByKeyboard,
  clear,
  enterCombo,
  expectCommitted,
  expectNamesAndRoles,
  expectPopup,
  expectUnavailable,
  input,
  labelFor,
  list,
  multipleLabels,
  option,
  select,
} from "#components/usa-combo-box/assertions.mjs";

const multipleIds = [
  "fruit",
  "more-fruit",
  "even-more-fruit",
  "even-more-more-fruit",
];

async function expectPopupReferences(page, selected) {
  await expectPopup(page, false);
  expect(await input(page).getAttribute("aria-autocomplete")).toBe("list");
  expect(await list(page).getAttribute("aria-labelledby")).toBe(
    await (await labelFor(page)).getAttribute("id"),
  );
  await enterCombo(page);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("blackb");
  await expectPopup(page, true);
  const options = list(page).getByRole("option");
  expect(await options.count()).toBe(1);
  expect(await options.first().innerText()).toBe("Blackberry");
  await page.keyboard.press("ArrowDown");
  expect(await input(page).getAttribute("aria-activedescendant")).toBe(
    await options.first().getAttribute("id"),
  );
  expect(await options.first().getAttribute("aria-selected")).toBe(
    String(selected),
  );
  await page.keyboard.press("Escape");
  await expectPopup(page, false);
  expect(await input(page).getAttribute("aria-activedescendant")).toBe("");
}

async function expectSynchronizedValue(page, initial, label) {
  const checkedValue = () =>
    select(page).locator("option:checked").getAttribute("value");
  await expectCommitted(page, initial, label);
  expect(await checkedValue()).toBe(initial);
  await enterCombo(page);
  await chooseByKeyboard(page, "apple");
  await expectCommitted(page, "apple", "Apple");
  expect(await select(page).locator("option:checked").innerText()).toBe(
    "Apple",
  );
  await input(page).click();
  await expectPopup(page, true);
  expect(await option(page, "Apple").getAttribute("aria-selected")).toBe(
    "true",
  );
  await page.keyboard.press("Escape");
  await clear(page).click();
  await expectCommitted(page, "", "");
  expect(await checkedValue()).toBe("");
}

describe("default variant", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await expectNamesAndRoles(page);
  });

  test("[CX-S02] Expanded state and listbox references follow the list", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await expectPopupReferences(page, false);
  });

  test("[CX-S03] Input, select and selected option agree on the value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await expectSynchronizedValue(page, "", "");
  });
});

describe("preset configuration", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectNamesAndRoles(page);
  });

  test("[CX-S02] Expanded state and listbox references follow the list", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectPopupReferences(page, true);
  });

  test("[CX-S03] Input, select and selected option agree on the value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectSynchronizedValue(page, "blackberry", "Blackberry");
  });
});

describe("placeholder configuration", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("placeholder");
    await expectNamesAndRoles(page);
  });

  test("[CX-S02] Expanded state and listbox references follow the list", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("placeholder");
    await expectPopupReferences(page, false);
  });
});

describe("required configuration", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("required");
    await expectNamesAndRoles(page);
  });
});

describe("disabled variant", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("disabled");
    await expectNamesAndRoles(page);
  });

  test("[CX-S04] Input and buttons are exposed as disabled", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("disabled");
    await expectUnavailable(page, "disabled");
  });
});

describe("disabled preset configuration", () => {
  test("[CX-S04] Input and buttons are exposed as disabled", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("disabled-preset");
    await expectUnavailable(page, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[CX-S01] Input and icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled");
    await expectNamesAndRoles(page);
  });

  test("[CX-S04] Input and buttons are exposed as disabled", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled");
    await expectUnavailable(page, "aria-disabled");
  });
});

describe("aria-disabled preset configuration", () => {
  test("[CX-S04] Input and buttons are exposed as disabled", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled-preset");
    await expectUnavailable(page, "aria-disabled");
  });
});

describe("multiple variant", () => {
  test("[CX-S01] Each input and its icon buttons expose names and roles", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("multiple");
    await expectNamesAndRoles(page, multipleLabels);
  });

  test("[CX-S05] Four combo boxes have unique references, Tab order and independent values", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("multiple");
    const ids = await page
      .locator(".usa-combo-box__input")
      .evaluateAll((elements) => elements.map((element) => element.id));
    expect(ids).toEqual(multipleIds);
    const listIds = [];
    for (const [index, id] of ids.entries()) {
      const listId = await list(page, index).getAttribute("id");
      listIds.push(listId);
      expect(await input(page, index).getAttribute("aria-controls")).toBe(
        listId,
      );
      const label = page.locator(`label[for="${id}"]`);
      expect(await label.count()).toBe(1);
      expect(await list(page, index).getAttribute("aria-labelledby")).toBe(
        await label.getAttribute("id"),
      );
    }
    expect(new Set(listIds).size).toBe(4);
    await expectFocusSequence(page, "Tab", [
      "before-combo-box",
      ...ids,
      "after-combo-box",
    ]);
    const chosen = (index) => (index % 2 ? "blackberry" : "apple");
    for (const [index, id] of ids.entries()) {
      await input(page, index).click();
      await expectFocus(page, id);
      await chooseByKeyboard(
        page,
        index % 2 ? "blackb" : "apple",
        "Enter",
        index,
      );
      for (let other = 0; other < ids.length; other += 1)
        expect(await select(page, other).inputValue()).toBe(
          other <= index ? chosen(other) : "",
        );
    }
  });
});
