import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { activeMatches, focusedDescription } from "#support/focus.mjs";
import {
  comboInput,
  dateButton,
  dateInput,
  expectClosedAt,
  expectOpen,
  openCount,
  openWithKey,
  tabWithinDialog,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

/**
 * The nested-form test pattern places a USWDS date picker and combo box inside
 * the default dialog. These checks cover how the dialog and those widgets work
 * together. Each widget's own behavior belongs to its own suite.
 */
const calendar = `${wrapper} .usa-date-picker__calendar`;
const focusedDay = `${wrapper} .usa-date-picker__calendar__date--focused`;
const comboList = `${wrapper} .usa-combo-box__list`;
const focusedOption = `${wrapper} .usa-combo-box__list-option--focused`;

async function openCalendar(page, openModal) {
  // A fixed date keeps the calendar's days stable.
  await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
  await openModal("nested-form");
  await openWithKey(page);
  await tabWithinDialog(page, dateButton, "Shift+Tab");
  await page.keyboard.press("Space");
  expect(await page.locator(`${calendar}:not([hidden])`).count()).toBe(1);
  expect(await activeMatches(page, focusedDay)).toBe(true);
}

async function openComboList(page, openModal) {
  await openModal("nested-form");
  await openWithKey(page);
  await tabWithinDialog(page, comboInput, "Shift+Tab");
  await page.keyboard.type("Box");
  expect(await page.locator(`${comboList}:not([hidden])`).count()).toBe(1);
}

/**
 * Presses `key` 12 times from the open popup and expects focus to
 * stay inside the open dialog and to reach at least one other control.
 */
async function expectPopupTabStaysInDialog(page, key) {
  const start = await focusedDescription(page);
  const trace = [start];
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press(key);
    trace.push(await focusedDescription(page));
    expect(
      await activeMatches(page, `${wrapper} *`),
      `Focus must stay inside the dialog after ${key}: ${trace.join(" > ")}`,
    ).toBe(true);
    expect(await openCount(page)).toBe(1);
  }
  expect(
    trace.some((target) => target !== start),
    `${key} must reach another control: ${trace.join(" > ")}`,
  ).toBe(true);
}

describe("nested-form variant, date picker", () => {
  /**
   * Scenario: open the calendar from the keyboard, move one day with
   * ArrowRight and choose it with Enter.
   * Expected: the date is entered, the calendar closes with focus back on the
   * date field, and the dialog stays open on the same page.
   */
  test("[MD-K08] Choosing a date from the calendar with the keyboard keeps the dialog open", async ({
    page,
    openModal,
  }) => {
    await observeWindowRequests(page);
    await openCalendar(page, openModal);
    await expectNoContextChange(page, async () => {
      expect(await page.locator(focusedDay).getAttribute("data-value")).toBe(
        "2026-06-15",
      );
      await page.keyboard.press("ArrowRight");
      expect(await page.locator(focusedDay).getAttribute("data-value")).toBe(
        "2026-06-16",
      );
      await page.keyboard.press("Enter");
      expect(await page.locator(dateInput).inputValue()).toBe("06/16/2026");
      expect(await page.locator(`${calendar}[hidden]`).count()).toBe(1);
      expect(await activeMatches(page, dateInput)).toBe(true);
      await expectOpen(page);
    });
  });

  /**
   * Scenario: press Escape in the open calendar, then Escape again.
   * Expected: the first Escape closes only the calendar and returns focus to
   * the date field; the second closes the dialog (APG dialog and date picker
   * patterns).
   */
  test(
    "[MD-K08-escape] The first Escape closes only the calendar and the second closes the dialog",
    { tags: ["MD-NESTED-ESCAPE"] },
    async ({ page, openModal }) => {
      await openCalendar(page, openModal);
      await page.keyboard.press("Escape");
      expect(await page.locator(`${calendar}[hidden]`).count()).toBe(1);
      await expectOpen(page);
      expect(await activeMatches(page, dateInput)).toBe(true);
      await page.keyboard.press("Escape");
      await expectClosedAt(page);
    },
  );

  /**
   * Scenario: with the calendar open, press Tab 12 times.
   * Expected: focus moves between controls and never leaves the dialog,
   * including controls the calendar created after the dialog opened.
   */
  test("[MD-K09] Tab from the open calendar stays inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openCalendar(page, openModal);
    await expectPopupTabStaysInDialog(page, "Tab");
  });

  /**
   * Scenario: with the calendar open, press Shift+Tab 12 times.
   * Expected: focus moves between controls and never leaves the dialog,
   * including controls the calendar created after the dialog opened.
   */
  test(
    "[MD-K09] Shift+Tab from the open calendar stays inside the dialog",
    { tags: ["MD-NESTED-FOCUS-TRAP"] },
    async ({ page, openModal }) => {
      await openCalendar(page, openModal);
      await expectPopupTabStaysInDialog(page, "Shift+Tab");
    },
  );
});

describe("nested-form variant, combo box", () => {
  /**
   * Scenario: type "Box", move to an option with ArrowDown and choose it with
   * Enter.
   * Expected: the option is selected, the list closes with focus on the combo
   * box, and the dialog stays open on the same page.
   */
  test("[MD-K08] Choosing a combo box option with the keyboard keeps the dialog open", async ({
    page,
    openModal,
  }) => {
    await observeWindowRequests(page);
    await openComboList(page, openModal);
    await expectNoContextChange(page, async () => {
      await page.keyboard.press("ArrowDown");
      expect(await activeMatches(page, focusedOption)).toBe(true);
      expect(
        await page
          .locator(focusedOption)
          .evaluate((element) => [
            element.dataset.value,
            element.textContent.trim(),
          ]),
      ).toEqual(["box", "Box"]);
      await page.keyboard.press("Enter");
      expect(await page.locator(`${wrapper} select`).inputValue()).toBe("box");
      expect(await page.locator(comboInput).inputValue()).toBe("Box");
      expect(await page.locator(`${comboList}[hidden]`).count()).toBe(1);
      expect(await activeMatches(page, comboInput)).toBe(true);
      await expectOpen(page);
    });
  });

  /**
   * Scenario: type "Box" to open the list, press Escape, then Escape again.
   * Expected: the first Escape closes only the list and keeps focus on the
   * combo box; the second closes the dialog (APG dialog and combobox
   * patterns).
   */
  test(
    "[MD-K08-escape] The first Escape closes only the combo box list and the second closes the dialog",
    { tags: ["MD-NESTED-ESCAPE"] },
    async ({ page, openModal }) => {
      await openComboList(page, openModal);
      await page.keyboard.press("Escape");
      expect(await page.locator(`${comboList}[hidden]`).count()).toBe(1);
      await expectOpen(page);
      expect(await activeMatches(page, comboInput)).toBe(true);
      await page.keyboard.press("Escape");
      await expectClosedAt(page);
    },
  );

  test("[MD-K09] Tab from the open combo box list stays inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openComboList(page, openModal);
    await expectPopupTabStaysInDialog(page, "Tab");
  });

  /**
   * Scenario: type "Box" to open the list, then press Shift+Tab 12 times.
   * Expected: focus moves between controls and never leaves the dialog.
   */
  test(
    "[MD-K09] Shift+Tab from the open combo box list stays inside the dialog",
    { tags: ["MD-NESTED-FOCUS-TRAP"] },
    async ({ page, openModal }) => {
      await openComboList(page, openModal);
      await expectPopupTabStaysInDialog(page, "Shift+Tab");
    },
  );
});
