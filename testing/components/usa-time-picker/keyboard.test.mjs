import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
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
import {
  chooseTime,
  enterTimePicker,
  expectHighlighted,
  typeQuery,
} from "#components/usa-time-picker/assertions.mjs";

const before = "before-time-picker";
const after = "after-time-picker";
const sentinels = { before, after };

/**
 * Each query, typed over the last, keeps all `count` times listed and
 * highlights the time it names while the value stays `value`.
 */
async function expectMatches(page, queries, { count, value = "" }) {
  for (const [query, name] of queries) {
    await typeQuery(page, query);
    expect(await list(page).getByRole("option").count()).toBe(count);
    expect(await page.locator(".usa-combo-box__status").innerText()).toBe(
      `${count} results available.`,
    );
    await expectHighlighted(page, name);
    expect(await select(page).inputValue()).toBe(value);
  }
}

describe("default variant", () => {
  test("[TP-K01] Tab leaves the collapsed time picker without a new time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await expectTabLeaves(page, { key: "Tab", target: after, values: [""] });
  });

  test("[TP-K01] Shift+Tab leaves the collapsed time picker without a new time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: before,
      values: [""],
    });
  });

  test("[TP-K01] Tab closes the open list and leaves without a new time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: after,
      expanded: true,
      values: [""],
    });
  });

  test("[TP-K01] Shift+Tab closes the open list and leaves without a new time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: before,
      expanded: true,
      values: [""],
    });
  });

  test("[TP-K02] Enter commits the time a typed query highlights", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await chooseTime(page, "1p", "1:00pm", "Enter");
    await expectCommitted(page, "13:00", "1:00pm");
  });

  test("[TP-K02] Space commits the time a typed query highlights", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await chooseTime(page, "4p", "4:00pm", "Space");
    await expectCommitted(page, "16:00", "4:00pm");
  });

  /**
   * Queries: "1p", "4p", "2:30p", "1:30pm", "10", "12a" and "12p".
   */
  test("[TP-K03] Typed hours, minutes and am or pm highlight the matching time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await expectMatches(
      page,
      [
        ["1p", "1:00pm"],
        ["4p", "4:00pm"],
        ["2:30p", "2:30pm"],
        ["1:30pm", "1:30pm"],
        ["10", "10:00am"],
        ["12a", "12:00am"],
        ["12p", "12:00pm"],
      ],
      { count: 48 },
    );
  });

  test("[TP-K03] Enter commits a fully typed time from the input", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await typeQuery(page, "2:30pm");
    await expectHighlighted(page, "2:30pm");
    await page.keyboard.press("Enter");
    await expectPopup(page, false);
    await expectCommitted(page, "14:30", "2:30pm");
    expect(await isFocused(input(page))).toBe(true);
  });

  test("[TP-K05] Keyboard clear removes a chosen time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await chooseTime(page, "4p", "4:00pm");
    await expectKeyboardClear(page);
  });

  test("[TP-K09] Standard text editing keys work in the input", async ({
    page,
    openTimePicker,
  }) => {
    const caret = () =>
      input(page).evaluate((element) => element.selectionStart);
    await openTimePicker("default");
    await enterTimePicker(page);
    await page.keyboard.type("1:30pm");
    expect(await input(page).inputValue()).toBe("1:30pm");
    expect(await caret()).toBe(6);
    await page.keyboard.press("ArrowLeft");
    expect(await caret()).toBe(5);
    await page.keyboard.press("ArrowRight");
    expect(await caret()).toBe(6);
    await page.keyboard.press("Backspace");
    expect(await input(page).inputValue()).toBe("1:30p");
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("Backspace");
    await expectCommitted(page, "", "");
    expect(await isFocused(input(page))).toBe(true);
  });
});

describe("default value variant", () => {
  test("[TP-K01] Tab closes the open list and leaves with the preset time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await enterTimePicker(page);
    await expectTabLeaves(page, {
      key: "Tab",
      target: after,
      expanded: true,
      values: ["13:00"],
    });
  });

  test("[TP-K01] Shift+Tab closes the open list and leaves with the preset time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await enterTimePicker(page);
    await expectTabLeaves(page, {
      key: "Shift+Tab",
      target: before,
      expanded: true,
      values: ["13:00"],
    });
  });

  test("[TP-K02] Enter replaces the preset with the time a typed query highlights", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await enterTimePicker(page);
    await chooseTime(page, "9:30a", "9:30am");
    await expectCommitted(page, "09:30", "9:30am");
  });

  test("[TP-K03] Typed queries highlight the matching time and keep the preset", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await enterTimePicker(page);
    await expectMatches(
      page,
      [
        ["4p", "4:00pm"],
        ["11:30p", "11:30pm"],
      ],
      { count: 48, value: "13:00" },
    );
  });

  test("[TP-K04] Escape abandons an uncommitted query", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectQueryAbandoned(page, "Escape", undefined, {
      value: "13:00",
      label: "1:00pm",
      before,
    });
  });

  /**
   * The list keeps every time, so the selected 1:00pm option is in the Tab
   * order and the first Tab stops on it before the second leaves.
   */
  test("[TP-K04] Tab abandons an uncommitted query", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectQueryAbandoned(page, "Tab", after, {
      value: "13:00",
      label: "1:00pm",
      before,
      through: option(page, "1:00pm"),
    });
  });

  test("[TP-K04] Shift+Tab abandons an uncommitted query", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectQueryAbandoned(page, "Shift+Tab", before, {
      value: "13:00",
      label: "1:00pm",
      before,
    });
  });

  test("[TP-K05] Keyboard clear removes the preset time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await enterTimePicker(page);
    await expectCommitted(page, "13:00", "1:00pm");
    await expectKeyboardClear(page);
  });
});

describe("disabled variant", () => {
  test("[TP-K06] Disabled input and toggle are skipped by Tab and ignore clicks", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("disabled");
    await expectDisabledInert(page, "", sentinels);
  });
});

describe("aria-disabled variant", () => {
  /**
   * Scenario: from a fresh page for each attempt, Tab into the aria-disabled
   * time picker, then type "1p", press ArrowDown, click the toggle, choose a
   * time with ArrowDown and Enter, or click the toggle and then 12:00am.
   * Expected: after every attempt the list stays closed and the value stays
   * empty.
   */
  test(
    "[TP-K07] Typing, ArrowDown, the toggle and time choice by keyboard or mouse change nothing",
    { tags: ["CX-ARIA-DISABLED"] },
    async ({ page, openTimePicker }) => {
      await expectAriaDisabledInert(page, openTimePicker, "aria-disabled", "", {
        query: "1p",
        optionName: "12:00am",
        before,
      });
    },
  );

  test("[TP-K07] Tab skips the hidden clear button", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("aria-disabled");
    await expectAriaDisabledClearSkipped(page, "", sentinels);
  });
});

describe("limits configuration", () => {
  test("[TP-K08] ArrowDown walks from the earliest to the latest allowed time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await enterTimePicker(page);
    await page.keyboard.press("ArrowDown");
    await expectPopup(page, true);
    expect(await isFocused(option(page, "9:00am"))).toBe(true);
    for (let step = 0; step < 33; step += 1)
      await page.keyboard.press("ArrowDown");
    expect(await isFocused(option(page, "5:00pm"))).toBe(true);
    await page.keyboard.press("Enter");
    await expectPopup(page, false);
    await expectCommitted(page, "17:00", "5:00pm");
  });

  /**
   * Queries: "8a" and "6p", which match no time between 9:00am and 5:00pm
   * at any keystroke, then "9:45a" inside the limits.
   */
  test("[TP-K08] A typed time outside the limits highlights nothing and commits nothing", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await enterTimePicker(page);
    for (const query of ["8a", "6p"]) {
      await typeQuery(page, query);
      expect(await list(page).getByRole("option").count()).toBe(33);
      expect(
        (await input(page).getAttribute("aria-activedescendant")) ?? "",
        "Input must reference no highlighted time",
      ).toBe("");
      await page.keyboard.press("Enter");
      await expectPopup(page, false);
      await expectCommitted(page, "", "");
    }
    await chooseTime(page, "9:45a", "9:45am");
    await expectCommitted(page, "09:45", "9:45am");
  });

  /**
   * Scenario: in the limits configuration, type "2:20p". "2:" highlights
   * 2:00pm, then "2:2" falls between the 2:15pm and 2:30pm steps and
   * matches no time.
   * Expected: once nothing matches, the input stops referencing 2:00pm, so
   * a screen reader does not report a time that Enter will not choose.
   */
  test(
    "[TP-K08] A time between steps drops the highlight of the last matching time",
    { tags: ["CX-HIGHLIGHT-REFERENCE-STALE"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("limits");
      await enterTimePicker(page);
      await typeQuery(page, "2:");
      await expectHighlighted(page, "2:00pm");
      await page.keyboard.type("20p");
      expect(
        (await input(page).getAttribute("aria-activedescendant")) ?? "",
        "Input must reference no highlighted time",
      ).toBe("");
    },
  );
});
