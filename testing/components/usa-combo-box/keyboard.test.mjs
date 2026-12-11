import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  chooseByKeyboard,
  enterCombo,
  expectAriaDisabledClearSkipped,
  expectAriaDisabledInert,
  expectCommitted,
  expectDisabledInert,
  expectKeyboardClear,
  expectPopup,
  expectQueryAbandoned,
  expectTabLeaves,
  input,
  list,
  option,
  select,
} from "#components/usa-combo-box/assertions.mjs";

/**
 * Checks the list, option positions and result count while it is open.
 */
async function expectOpenList(page, names, count) {
  await expectPopup(page, true);
  const options = list(page).getByRole("option");
  expect(await options.count()).toBe(count);
  if (names) expect(await options.allTextContents()).toEqual(names);
  for (const [index, item] of (await options.all()).entries()) {
    expect(await item.getAttribute("aria-setsize")).toBe(String(count));
    expect(await item.getAttribute("aria-posinset")).toBe(String(index + 1));
  }
  expect(await page.locator(".usa-combo-box__status").innerText()).toBe(
    `${count} result${count === 1 ? "" : "s"} available.`,
  );
}

async function expectKeyboardChoice(page, name, value) {
  await page.keyboard.press("ArrowDown");
  const target = option(page, name);
  expect(await input(page).getAttribute("aria-activedescendant")).toBe(
    await target.getAttribute("id"),
  );
  expect(await isFocused(target)).toBe(true);
  await page.keyboard.press("Enter");
  await expectPopup(page, false);
  await expectCommitted(page, value, name);
  expect(await isFocused(input(page))).toBe(true);
}

describe("default variant", () => {
  test("[CX-K01] Tab leaves the collapsed combo box without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: "after-combo-box",
      values: [""],
    });
  });

  test("[CX-K01] Shift+Tab leaves the collapsed combo box without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: "before-combo-box",
      values: [""],
    });
  });

  test("[CX-K01] Tab closes the open list and leaves without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: "after-combo-box",
      expanded: true,
      values: [""],
    });
  });

  test("[CX-K01] Shift+Tab closes the open list and leaves without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: "before-combo-box",
      expanded: true,
      values: [""],
    });
  });

  test("[CX-K02] Enter commits a filtered option", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await chooseByKeyboard(page, "blackb", "Enter");
    await expectCommitted(page, "blackberry", "Blackberry");
    expect(await select(page).locator("option:checked").innerText()).toBe(
      "Blackberry",
    );
  });

  test("[CX-K02] Space commits a filtered option", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await chooseByKeyboard(page, "blackb", "Space");
    await expectCommitted(page, "blackberry", "Blackberry");
    expect(await select(page).locator("option:checked").innerText()).toBe(
      "Blackberry",
    );
  });

  test("[CX-K03] Keyboard clear removes a chosen value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await chooseByKeyboard(page, "blackb");
    await expectCommitted(page, "blackberry", "Blackberry");
    await expectKeyboardClear(page);
  });

  test("[CX-K08] Standard text editing keys work in the input", async ({
    page,
    openComboBox,
  }) => {
    const caret = () =>
      input(page).evaluate((element) => element.selectionStart);
    await openComboBox("default");
    await enterCombo(page);
    await page.keyboard.type("apple");
    expect(await input(page).inputValue()).toBe("apple");
    expect(await caret()).toBe(5);
    await page.keyboard.press("ArrowLeft");
    expect(await caret()).toBe(4);
    await page.keyboard.press("ArrowRight");
    expect(await caret()).toBe(5);
    await page.keyboard.press("Backspace");
    expect(await input(page).inputValue()).toBe("appl");
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("Backspace");
    await expectCommitted(page, "", "");
    expect(await isFocused(input(page))).toBe(true);
  });
});

describe("preset configuration", () => {
  test("[CX-K01] Tab leaves the collapsed combo box without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: "after-combo-box",
      values: ["blackberry"],
    });
  });

  test("[CX-K01] Shift+Tab leaves the collapsed combo box without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: "before-combo-box",
      values: ["blackberry"],
    });
  });

  test("[CX-K01] Tab closes the open list and leaves without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: "after-combo-box",
      expanded: true,
      values: ["blackberry"],
    });
  });

  test("[CX-K01] Shift+Tab closes the open list and leaves without a new value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: "before-combo-box",
      expanded: true,
      values: ["blackberry"],
    });
  });

  test("[CX-K02] Enter replaces the preset with a filtered option", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await chooseByKeyboard(page, "apric", "Enter");
    await expectCommitted(page, "apricot", "Apricot");
  });

  test("[CX-K02] Space replaces the preset with a filtered option", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await chooseByKeyboard(page, "apric", "Space");
    await expectCommitted(page, "apricot", "Apricot");
  });

  test("[CX-K03] Keyboard clear removes the preset value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await enterCombo(page);
    await expectCommitted(page, "blackberry", "Blackberry");
    await expectKeyboardClear(page);
  });

  test("[CX-K04] Escape abandons an uncommitted query", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectQueryAbandoned(page, "Escape");
  });

  test("[CX-K04] Tab abandons an uncommitted query", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectQueryAbandoned(page, "Tab", "after-combo-box");
  });

  test("[CX-K04] Shift+Tab abandons an uncommitted query", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectQueryAbandoned(page, "Shift+Tab", "before-combo-box");
  });
});

describe("multiple variant", () => {
  test("[CX-K01] Tab closes the first open list and reaches the next combo box", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("multiple");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: "more-fruit",
      expanded: true,
      values: ["", ""],
    });
  });

  test("[CX-K01] Shift+Tab closes the first open list and reaches the previous control", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("multiple");
    await enterCombo(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: "before-combo-box",
      expanded: true,
      values: ["", ""],
    });
  });
});

describe("disabled variant", () => {
  test("[CX-K05] Disabled input and toggle are skipped by Tab and ignore clicks", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("disabled");
    await expectDisabledInert(page, "");
  });
});

describe("disabled preset configuration", () => {
  test("[CX-K05] Disabled input and toggle are skipped by Tab and ignore clicks", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("disabled-preset");
    await expectDisabledInert(page, "blackberry");
  });
});

describe("aria-disabled variant", () => {
  /**
   * Scenario: from a fresh page for each attempt, Tab into the aria-disabled
   * combo box, then type "apple", press ArrowDown, click the toggle, choose an
   * option with ArrowDown and Enter, or click the toggle and then Apple.
   * Expected: after every attempt the list stays closed and the value stays
   * empty.
   */
  test(
    "[CX-K06] Typing, ArrowDown, the toggle and option choice by keyboard or mouse change nothing",
    { tags: ["CX-ARIA-DISABLED"] },
    async ({ page, openComboBox }) => {
      await expectAriaDisabledInert(page, openComboBox, "aria-disabled", "");
    },
  );

  test("[CX-K06] Tab skips the hidden clear button", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("aria-disabled");
    await expectAriaDisabledClearSkipped(page, "");
  });
});

describe("aria-disabled preset configuration", () => {
  /**
   * Scenario: from a fresh page for each attempt, Tab into the aria-disabled
   * combo box, then type "apple", press ArrowDown, click the toggle, choose an
   * option with ArrowDown and Enter, or click the toggle and then Apple.
   * Expected: after every attempt the list stays closed and the value stays
   * Blackberry.
   */
  test(
    "[CX-K06] Typing, ArrowDown, the toggle and option choice by keyboard or mouse change nothing",
    { tags: ["CX-ARIA-DISABLED"] },
    async ({ page, openComboBox }) => {
      await expectAriaDisabledInert(
        page,
        openComboBox,
        "aria-disabled-preset",
        "Blackberry",
      );
    },
  );

  /**
   * Scenario: open the aria-disabled combo box preset to Blackberry, Tab into
   * the input and press Tab again.
   * Expected: the clear button is not shown, focus moves past the widget and
   * the value stays blackberry.
   */
  test(
    "[CX-K06] Tab skips the hidden clear button",
    { tags: ["CX-ARIA-DISABLED-CLEAR-SHOWN"] },
    async ({ page, openComboBox }) => {
      await openComboBox("aria-disabled-preset");
      await expectAriaDisabledClearSkipped(page, "blackberry");
    },
  );
});

describe("custom filter configuration", () => {
  test("[CX-K09] Keyboard chooses from options that match the custom filter", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("custom-filter");
    expect(
      await page.locator(".usa-combo-box").getAttribute("data-filter"),
    ).toBe("{{query}}.*");
    await enterCombo(page);
    await page.keyboard.type("st");
    expect(await input(page).inputValue()).toBe("st");
    await expectOpenList(page, ["Starfruit", "Strawberry"], 2);
    expect(await select(page).inputValue()).toBe("");
    await expectKeyboardChoice(page, "Starfruit", "starfruit");
  });
});

describe("no-filtering configuration", () => {
  test("[CX-K10] Keyboard commits the highlighted match from the full list", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("no-filtering");
    await enterCombo(page);
    await page.keyboard.type("oo");
    await expectOpenList(page, null, 64);
    const match = option(page, "Blood orange");
    expect(await match.getAttribute("aria-posinset")).toBe("6");
    expect(await input(page).getAttribute("aria-activedescendant")).toBe(
      await match.getAttribute("id"),
    );
    expect(await match.getAttribute("aria-selected")).toBe("false");
    await expectKeyboardChoice(page, "Blood orange", "blood orange");
  });

  /**
   * Scenario: type "oo", which highlights Blood orange, then "z", so "ooz"
   * matches no option in the full list.
   * Expected: once nothing matches, the input stops referencing Blood orange,
   * so a screen reader does not report an option that Enter will not choose.
   */
  test(
    "[CX-K10] A query that stops matching drops the highlight of the last match",
    { tags: ["CX-HIGHLIGHT-REFERENCE-STALE"] },
    async ({ page, openComboBox }) => {
      await openComboBox("no-filtering");
      await enterCombo(page);
      await page.keyboard.type("oo");
      expect(await input(page).getAttribute("aria-activedescendant")).toBe(
        await option(page, "Blood orange").getAttribute("id"),
      );
      await page.keyboard.type("z");
      await expectOpenList(page, null, 64);
      expect(
        (await input(page).getAttribute("aria-activedescendant")) ?? "",
        "Input must reference no highlighted option",
      ).toBe("");
    },
  );
});

describe("diacritics configuration", () => {
  test("[CX-K11] Keyboard chooses and clears an accented option with its value", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("diacritics");
    expect(await page.locator('select option[value="acai"]').innerText()).toBe(
      "Açaí",
    );
    await enterCombo(page);
    await page.keyboard.type("Açaí");
    await expectOpenList(page, ["Açaí"], 1);
    expect(await option(page, "Açaí").getAttribute("data-value")).toBe("acai");
    await expectKeyboardChoice(page, "Açaí", "acai");
    await expectKeyboardClear(page);
  });
});
