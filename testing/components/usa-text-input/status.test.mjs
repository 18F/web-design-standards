import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { reviewErrors } from "#components/usa-text-input/fixture.mjs";
import {
  input,
  tabToField,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/**
 * Records every error message added to the page with its role, text and
 * whether it is hidden from screen readers at the moment it arrives, as a
 * screen reader meets it.
 */
const recordInsertedMessages = (page) =>
  page.evaluate(() => {
    window.insertedMessages = [];
    new window.MutationObserver((records) => {
      for (const { addedNodes } of records)
        for (const node of addedNodes)
          if (node.matches?.(".usa-error-message"))
            window.insertedMessages.push({
              id: node.id,
              role: node.getAttribute("role"),
              text: node.textContent.trim(),
              hidden:
                !node.checkVisibility() ||
                node.closest('[aria-hidden="true"]') !== null,
            });
    }).observe(document.body, { childList: true, subtree: true });
  });

/** The message each blank field gets, as it arrives. */
const insertedAlerts = [input, textarea].map((field) => ({
  id: `${field.id}-error`,
  role: "alert",
  text: reviewErrors[field.id],
  hidden: false,
}));

/**
 * Enter in the blank input submits the form, which inserts an alert with its
 * text for each blank field while focus stays in the input. A second Enter
 * inserts fresh alerts, so the problem is announced again.
 */
async function expectEnterInsertsAlerts(page) {
  expect(await page.locator(".usa-error-message").count()).toBe(0);
  await tabToField(page, input);
  await recordInsertedMessages(page);
  await page.keyboard.press("Enter");
  expect(
    await page.evaluate(() => window.insertedMessages),
    "Inserted error messages",
  ).toEqual(insertedAlerts);
  await expectFocus(page, input.id);
  await page.keyboard.press("Enter");
  expect(
    await page.evaluate(() => window.insertedMessages),
    "Inserted error messages",
  ).toEqual([...insertedAlerts, ...insertedAlerts]);
  await expectFocus(page, input.id);
  expect(await page.locator(".usa-error-message").count()).toBe(2);
}

describe("consumer review example", () => {
  test("[TI-L01] Enter in a blank field inserts an alert for each blank field and keeps focus there", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await expectEnterInsertsAlerts(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the consumer inserts each error message without its alert
   * role, so nothing announces it.
   * Expected: the alert check rejects the inserted messages.
   */
  test(
    "[TI-L01] An error message inserted without the alert role fails the alert check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("review");
      await page.evaluate(() => {
        const { before } = window.Element.prototype;
        window.Element.prototype.before = function (...nodes) {
          for (const node of nodes) node.removeAttribute?.("role");
          return before.apply(this, nodes);
        };
      });
      await expect(expectEnterInsertsAlerts(page)).rejects.toThrow(
        "Inserted error messages",
      );
    },
  );
});
