import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import {
  clear,
  expectCommitted,
  expectNamesAndRoles,
  expectPopup,
  expectUnavailable,
  input,
  labelFor,
  list,
  option,
  select,
  toggle,
} from "#components/usa-combo-box/assertions.mjs";
import {
  chooseTime,
  enterTimePicker,
  expectHighlighted,
  expectListedTimes,
  timePickerLabel,
  timesBetween,
  typeQuery,
} from "#components/usa-time-picker/assertions.mjs";

const labels = [timePickerLabel];

/** Opens the list with the toggle and expects it to offer `times`. */
async function expectOfferedTimes(page, times) {
  await toggle(page).click();
  await expectPopup(page, true);
  await expectListedTimes(page, times);
}

/**
 * The collapsed input references its labelled listbox. Typing `query`
 * expands it and highlights `name` through aria-activedescendant, `selected`
 * is the only option exposed as selected, and Escape collapses it again.
 */
async function expectPopupReferences(page, query, name, selected) {
  await expectPopup(page, false);
  expect(await input(page).getAttribute("aria-autocomplete")).toBe("list");
  expect(await list(page).getAttribute("aria-labelledby")).toBe(
    await (await labelFor(page)).getAttribute("id"),
  );
  await enterTimePicker(page);
  await typeQuery(page, query);
  await expectHighlighted(page, name);
  expect(
    await list(page)
      .locator('[role="option"][aria-selected="true"]')
      .allInnerTexts(),
  ).toEqual(selected ? [selected] : []);
  await page.keyboard.press("Escape");
  await expectPopup(page, false);
  expect(await input(page).getAttribute("aria-activedescendant")).toBe("");
}

async function expectSynchronizedValue(page, initial, name) {
  await expectCommitted(page, initial, name);
  await enterTimePicker(page);
  await chooseTime(page, "4p", "4:00pm");
  await expectCommitted(page, "16:00", "4:00pm");
  expect(await select(page).locator("option:checked").innerText()).toBe(
    "4:00pm",
  );
  await toggle(page).click();
  await expectPopup(page, true);
  expect(await option(page, "4:00pm").getAttribute("aria-selected")).toBe(
    "true",
  );
  await page.keyboard.press("Escape");
  await clear(page).click();
  await expectCommitted(page, "", "");
}

describe("default variant", () => {
  test("[TP-S01] Input and icon buttons expose names and roles", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectNamesAndRoles(page, labels);
  });

  test("[TP-S02] The list offers every half hour from 12:00am to 11:30pm", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    const times = timesBetween();
    expect(times).toHaveLength(48);
    expect([times[0].name, times[24].name, times.at(-1).name]).toEqual([
      "12:00am",
      "12:00pm",
      "11:30pm",
    ]);
    await expectOfferedTimes(page, times);
  });

  test("[TP-S03] Expanded state, listbox references and the highlighted time follow the list", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectPopupReferences(page, "1p", "1:00pm", null);
  });

  test("[TP-S04] Input, select and selected option agree on the time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectSynchronizedValue(page, "", "");
  });
});

describe("default value variant", () => {
  test("[TP-S01] Input and icon buttons expose names and roles", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectNamesAndRoles(page, labels);
  });

  test("[TP-S02] The list offers every half hour from 12:00am to 11:30pm", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectOfferedTimes(page, timesBetween());
  });

  test("[TP-S03] Expanded state, listbox references and the highlighted time follow the list", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectPopupReferences(page, "4p", "4:00pm", "1:00pm");
  });

  test("[TP-S04] Input, select and selected option agree on the time", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectSynchronizedValue(page, "13:00", "1:00pm");
  });
});

describe("limits configuration", () => {
  test("[TP-S01] Input and icon buttons expose names and roles", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await expectNamesAndRoles(page, labels);
  });

  test("[TP-S02] The list offers every 15 minutes from 9:00am to 5:00pm", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    const times = timesBetween(9 * 60, 17 * 60, 15);
    expect(times).toHaveLength(33);
    expect([times[0].name, times[1].name, times.at(-1).name]).toEqual([
      "9:00am",
      "9:15am",
      "5:00pm",
    ]);
    await expectOfferedTimes(page, times);
  });

  test("[TP-S03] Expanded state, listbox references and the highlighted time follow the list", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await expectPopupReferences(page, "2:45p", "2:45pm", null);
  });
});

describe("disabled variant", () => {
  test("[TP-S01] Input and icon buttons expose names and roles", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("disabled");
    await expectNamesAndRoles(page, labels);
  });

  test("[TP-S05] Input and buttons are exposed as disabled", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("disabled");
    await expectUnavailable(page, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[TP-S01] Input and icon buttons expose names and roles", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("aria-disabled");
    await expectNamesAndRoles(page, labels);
  });

  test("[TP-S05] Input and buttons are exposed as disabled", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("aria-disabled");
    await expectUnavailable(page, "aria-disabled");
  });
});
