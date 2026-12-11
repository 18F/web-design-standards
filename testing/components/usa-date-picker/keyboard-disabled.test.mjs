import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo, tabToward } from "#support/focus.mjs";
import { submitWithKeyboard } from "#support/forms.mjs";
import { clickCenterInViewport } from "#support/pointer.mjs";
import {
  calendar,
  input,
  internal,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";
import { states } from "#components/usa-date-picker/disabled.mjs";

/** The submitted entries of a field holding `value`. */
const submitted = (value) => [["appointment-date", value]];

/** The field and toggle both carry `state`, and the calendar is closed. */
async function expectState(page, state) {
  const expected = states[state];
  for (const selector of [input, toggle]) {
    const control = page.locator(selector);
    expect(await control.count()).toBe(1);
    expect(await control.evaluate((element) => element.disabled)).toBe(
      expected.disabled,
    );
    expect(await control.getAttribute("aria-disabled")).toBe(expected.aria);
  }
  expect((await page.locator(input).getAttribute("readonly")) !== null).toBe(
    expected.readonly,
  );
  expect(await page.locator(calendar).isHidden()).toBe(true);
}

/** Calls a documented procedure from the unchanged source module. */
async function call(page, name) {
  expect(
    await page.evaluate((procedure) => {
      const component = window.datePickerTestAPI;
      if (typeof component?.[procedure] !== "function") return false;
      component[procedure](document.querySelector(".usa-date-picker"));
      return true;
    }, name),
    `The source module must export ${name}`,
  ).toBe(true);
}

/** Types `value` into the field and expects the internal input to hold `iso`. */
async function typeDate(page, value, iso) {
  await tabToward(page, input);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(value);
  expect(await page.locator(input).inputValue()).toBe(value);
  expect(await page.locator(internal).inputValue()).toBe(iso);
}

/**
 * Natively disabled: Tab skips both controls, a click cannot open the calendar
 * and the form omits the field.
 */
async function expectNativeDisabled(page, value) {
  await expectState(page, "disabled");
  expect(await page.locator(input).inputValue()).toBe(value);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#before-date-picker");
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#submit-form");
  await submitWithKeyboard(page, [], { submit: "#submit-form" });
  await clickCenterInViewport(page, toggle);
  expect(await page.locator(calendar).isHidden()).toBe(true);
}

/**
 * aria-disabled: both controls stay in the Tab order, typing cannot change the
 * read-only field, neither Space nor a click opens the calendar and the form
 * still submits the value.
 */
async function expectAriaDisabled(page, value) {
  await expectState(page, "aria-disabled");
  expect(await page.locator(input).inputValue()).toBe(value);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#before-date-picker");
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, input);
  await page.keyboard.type("04/07/1995");
  expect(await page.locator(input).inputValue()).toBe(value);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, toggle);
  await page.keyboard.press("Space");
  expect(await page.locator(calendar).isHidden()).toBe(true);
  await clickCenterInViewport(page, toggle);
  expect(await page.locator(calendar).isHidden()).toBe(true);
  await submitWithKeyboard(page, submitted(value), { submit: "#submit-form" });
}

describe("disabled variant in the consumer form example", () => {
  test("[DP-K06] Tab skips the field and toggle, a click opens nothing and submission omits the field", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("disabled", { form: 1 });
    await expectNativeDisabled(page, "");
  });
});

describe("disabled-preset configuration in the consumer form example", () => {
  test("[DP-K06] Tab skips the field and toggle, a click opens nothing and submission omits the date", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("disabled-preset", { form: 1 });
    await expectNativeDisabled(page, "03/06/1995");
  });
});

describe("aria-disabled variant in the consumer form example", () => {
  test("[DP-K06] The field and toggle stay focusable but inert and submission sends the empty value", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("aria-disabled", { form: 1 });
    await expectAriaDisabled(page, "");
  });
});

describe("aria-disabled-preset configuration in the consumer form example", () => {
  test("[DP-K06] The field and toggle stay focusable but inert and submission sends the date", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("aria-disabled-preset", { form: 1 });
    await expectAriaDisabled(page, "03/06/1995");
  });
});

describe("default-date variant in the consumer form example with the lifecycle procedures", () => {
  test("[DP-K06] Calling disable removes the field from Tab and submission, and enable restores it", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date", { form: 1, api: 1 });
    await expectState(page, "enabled");
    await call(page, "disable");
    await expectState(page, "disabled");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#before-date-picker");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#submit-form");
    await submitWithKeyboard(page, [], { submit: "#submit-form" });
    await call(page, "enable");
    await expectState(page, "enabled");
    await typeDate(page, "04/07/1995", "1995-04-07");
    await tabTo(page, toggle);
    await page.keyboard.press("Space");
    expect(await page.locator(calendar).isVisible()).toBe(true);
    await page.keyboard.press("Escape");
    await submitWithKeyboard(page, submitted("04/07/1995"), {
      submit: "#submit-form",
    });
  });

  test("[DP-K06] Calling ariaDisable keeps the date read-only but submitted, and enable restores it", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date", { form: 1, api: 1 });
    await expectState(page, "enabled");
    await call(page, "ariaDisable");
    await expectState(page, "aria-disabled");
    await tabTo(page, input);
    await page.keyboard.type("04/07/1995");
    expect(await page.locator(input).inputValue()).toBe("03/06/1995");
    await tabTo(page, toggle);
    await page.keyboard.press("Space");
    expect(await page.locator(calendar).isHidden()).toBe(true);
    await submitWithKeyboard(page, submitted("03/06/1995"), {
      submit: "#submit-form",
    });
    await call(page, "enable");
    await expectState(page, "enabled");
    await typeDate(page, "04/07/1995", "1995-04-07");
    await clickCenterInViewport(page, toggle);
    expect(await page.locator(calendar).isVisible()).toBe(true);
  });
});

describe("disabled-preset configuration in the consumer form example with the lifecycle procedures", () => {
  test("[DP-K06] Calling enable then ariaDisable keeps Tab and submission, and a final enable restores typing", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("disabled-preset", { form: 1, api: 1 });
    await expectState(page, "disabled");
    await call(page, "enable");
    await expectState(page, "enabled");
    await call(page, "ariaDisable");
    await expectState(page, "aria-disabled");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#before-date-picker");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, input);
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, toggle);
    await page.keyboard.press("Space");
    expect(await page.locator(calendar).isHidden()).toBe(true);
    await submitWithKeyboard(page, submitted("03/06/1995"), {
      submit: "#submit-form",
    });
    await call(page, "enable");
    await expectState(page, "enabled");
    await typeDate(page, "04/07/1995", "1995-04-07");
  });
});

describe("aria-disabled-preset configuration in the consumer form example with the lifecycle procedures", () => {
  test("[DP-K06] Calling enable then disable removes Tab access and the date, and a final enable restores it", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("aria-disabled-preset", { form: 1, api: 1 });
    await expectState(page, "aria-disabled");
    await call(page, "enable");
    await expectState(page, "enabled");
    await call(page, "disable");
    await expectState(page, "disabled");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#before-date-picker");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#submit-form");
    await submitWithKeyboard(page, [], { submit: "#submit-form" });
    await call(page, "enable");
    await expectState(page, "enabled");
    await tabTo(page, toggle, { key: "Shift+Tab" });
    await clickCenterInViewport(page, toggle);
    expect(await page.locator(calendar).isVisible()).toBe(true);
  });
});
