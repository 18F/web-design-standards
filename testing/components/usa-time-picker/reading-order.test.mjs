import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import { labelFor, select } from "#components/usa-combo-box/assertions.mjs";
import {
  timePickerHint,
  timePickerLabel,
  timesBetween,
} from "#components/usa-time-picker/assertions.mjs";

/**
 * With author styles removed, the label, then the hint, then the field are
 * visible in that order, and the times stay real text in time order.
 */
async function expectUnstyledOrder(page, times) {
  await removeAuthorStyles(page);
  const label = await labelFor(page);
  const hint = page.locator("#appointment-time-hint");
  expect(await label.isVisible()).toBe(true);
  expect((await label.textContent()).trim()).toBe(timePickerLabel);
  expect(await hint.isVisible()).toBe(true);
  expect((await hint.textContent()).trim()).toBe(timePickerHint);
  expect(await select(page).locator("option").allTextContents()).toEqual(
    times.map(({ name }) => name),
  );
  expect(
    await label.evaluate((element) => {
      const hintElement = document.getElementById("appointment-time-hint");
      const field = document.getElementById(element.htmlFor);
      const follows = (first, second) =>
        Boolean(
          first.compareDocumentPosition(second) &
          window.Node.DOCUMENT_POSITION_FOLLOWING,
        );
      return follows(element, hintElement) && follows(hintElement, field);
    }),
    "Label, hint and field must follow each other in source order",
  ).toBe(true);
}

describe("default variant", () => {
  test("[TP-O01] Label, hint and times keep their text and order without CSS", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectUnstyledOrder(page, timesBetween());
  });
});

describe("limits configuration", () => {
  test("[TP-O01] Label, hint and limited times keep their text and order without CSS", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await expectUnstyledOrder(page, timesBetween(9 * 60, 17 * 60, 15));
  });
});
