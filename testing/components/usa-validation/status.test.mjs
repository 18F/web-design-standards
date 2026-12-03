import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import {
  code,
  comment,
  fieldLocator,
  itemsFor,
  openPaused,
  recordStatusWrites,
  statusPause,
  statusWrites,
  submitButton,
  summaryFor,
  tabToField,
  validationState,
} from "#components/usa-validation/validation.mjs";

/** Keys typed 100 ms apart, ending with every requirement met. */
const typing = { [code.id]: ["a", "A", "1"], [comment.id]: [" ", "x", "y"] };

/**
 * How long L03 runs the clock after Tab: twice the summary pause, so a write
 * that leaving the field schedules has fired.
 */
const afterLeaving = 2 * statusPause;

/**
 * Scenario: on a paused clock, Tab onto the field and type the first character
 * of the value that meets every requirement.
 * Expected: the requirement items change at once, the screen-reader summary
 * stays empty for 999 ms and reads every requirement's status at 1000 ms,
 * and focus stays in the field.
 */
async function expectListThenStatus(page, field) {
  await tabToField(page, field);
  const key = field.met[0];
  await page.keyboard.press(key);
  expect(await validationState(page, field), "State after one key").toEqual({
    value: key,
    items: itemsFor(field, key),
    status: "",
  });
  await page.clock.runFor(statusPause - 1);
  expect(
    (await validationState(page, field)).status,
    "Status 999 ms after the key",
  ).toBe("");
  await page.clock.runFor(1);
  expect(
    (await validationState(page, field)).status,
    "Status 1000 ms after the key",
  ).toBe(summaryFor(field, key));
  await expectFocus(page, field.id);
}

/**
 * Scenario: on a paused clock, Tab onto the field and type three keys 100 ms
 * apart, recording every write to the screen-reader summary.
 * Expected: nothing is written until typing has paused for 1000 ms, then the
 * summary is written once with the final status, so no outdated or repeated
 * status is announced.
 */
async function expectOneSummaryAfterTyping(page, field) {
  await tabToField(page, field);
  await recordStatusWrites(page, field);
  const keys = typing[field.id];
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.clock.runFor(100);
  }
  await page.clock.runFor(statusPause - 101);
  expect(
    await statusWrites(page),
    "Status writes until typing has paused for 1000 ms",
  ).toEqual([]);
  await page.clock.runFor(1);
  expect(
    await statusWrites(page),
    "Status writes once typing has paused for 1000 ms",
  ).toEqual([summaryFor(field, keys.join(""))]);
  await expectFocus(page, field.id);
}

/**
 * Scenario: on a paused clock, type the value that meets every requirement,
 * let the summary settle, then record every write to it while pressing Tab
 * and running the clock for 2000 ms.
 * Expected: focus moves to the submit button, and the summary is written at
 * most once more, with the same final status.
 */
async function expectStatusOnceAfterLeaving(page, field) {
  const summary = summaryFor(field, field.met);
  await tabToField(page, field);
  await page.keyboard.type(field.met);
  await page.clock.runFor(statusPause);
  expect((await validationState(page, field)).status, "Status before Tab").toBe(
    summary,
  );
  await recordStatusWrites(page, field);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submitButton(page)),
    "The submit button must have focus after Tab from the field",
  ).toBe(true);
  await page.clock.runFor(afterLeaving);
  const writes = await statusWrites(page);
  expect(
    writes.filter((write) => write !== summary),
    "Status writes with another text after Tab",
  ).toEqual([]);
  expect(writes.length, "Status writes after Tab").toBeLessThanOrEqual(1);
}

/**
 * Installs a capture listener that stops the USWDS handler for the code field
 * and runs the same checks with one shared debounce, writing the summary
 * `copies` times once typing pauses.
 */
async function installSharedDebounce(page, copies) {
  await page.addInitScript((times) => {
    let timer;
    window.addEventListener(
      "input",
      (event) => {
        const field = event.target;
        if (field.id !== "code") return;
        event.stopImmediatePropagation();
        const summary = [...document.querySelectorAll("#validate-code li")]
          .map((item) => {
            const met = new RegExp(
              field.dataset[
                `validate${item.dataset.validator[0].toUpperCase()}${item.dataset.validator.slice(1)}`
              ],
            ).test(field.value);
            item.classList.toggle("usa-checklist__item--checked", met);
            const label = `${item.textContent} status ${met ? "complete" : "incomplete"}`;
            item.setAttribute("aria-label", label);
            return `${label}. `;
          })
          .join("");
        clearTimeout(timer);
        timer = setTimeout(() => {
          const status = document.getElementById("code-sr-summary");
          for (let write = 0; write < times; write += 1)
            status.textContent = summary;
        }, 1000);
      },
      true,
    );
  }, copies);
}

describe("default variant", () => {
  test("[VL-L01] One key updates the requirement list at once and the status 1000 ms later, keeping focus", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, code);
    await expectListThenStatus(page, code);
  });

  /**
   * Scenario: type "a", "A" and "1" 100 ms apart into the code field on a
   * paused clock.
   * Expected: no summary is written until 1000 ms after the last key, then
   * one summary with both requirements complete.
   */
  test(
    "[VL-L02] Typing several keys writes the status once, after typing pauses",
    { tags: ["VL-STATUS-REPEATED"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, code);
      await expectOneSummaryAfterTyping(page, code);
    },
  );

  /**
   * Scenario: type "A1" into the code field on a paused clock, let the
   * summary settle, press Tab and run the clock for 2000 ms.
   * Expected: focus moves to the submit button and the summary is written at
   * most once more, with both requirements complete.
   */
  test(
    "[VL-L03] Tab from the field rewrites the status at most once and moves focus to the button",
    { tags: ["VL-STATUS-REPEATED"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, code);
      await expectStatusOnceAfterLeaving(page, code);
    },
  );
});

describe("textarea variant", () => {
  test("[VL-L01] One key updates the requirement list at once and the status 1000 ms later, keeping focus", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, comment);
    await expectListThenStatus(page, comment);
  });

  /**
   * Scenario: type a space, "x" and "y" 100 ms apart into the comment field
   * on a paused clock.
   * Expected: no summary is written until 1000 ms after the last key, then
   * one summary with the requirement complete.
   */
  test(
    "[VL-L02] Typing several keys writes the status once, after typing pauses",
    { tags: ["VL-STATUS-REPEATED"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, comment);
      await expectOneSummaryAfterTyping(page, comment);
    },
  );

  test("[VL-L03] Tab from the field rewrites the status at most once and moves focus to the button", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, comment);
    await expectStatusOnceAfterLeaving(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: an input listener on the code field writes the summary at once,
   * without waiting for a pause.
   * Expected: the timing check rejects the status written before 1000 ms.
   */
  test(
    "[VL-L01] A status written at once fails the timing check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, code);
      await fieldLocator(page, code).evaluate((field) =>
        field.addEventListener("input", () => {
          document.getElementById("code-sr-summary").textContent = field.value;
        }),
      );
      await expect(expectListThenStatus(page, code)).rejects.toThrow(
        /State after one key/,
      );
    },
  );

  /**
   * Scenario: the code field's checks run with one shared debounce that
   * writes the final summary twice once typing pauses.
   * Expected: the repeat check rejects the second write of the same text.
   */
  test(
    "[VL-L02] A status written twice after typing pauses fails the repeat check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await installSharedDebounce(page, 2);
      await openPaused(page, openValidation, code);
      await expect(expectOneSummaryAfterTyping(page, code)).rejects.toThrow(
        /Status writes once typing has paused for 1000 ms/,
      );
    },
  );

  /**
   * Scenario: a change listener on the comment field writes the summary again
   * at once, so leaving the field writes it twice.
   * Expected: the rewrite check rejects the second write after Tab.
   */
  test(
    "[VL-L03] A comment status written twice after Tab fails the rewrite check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, comment);
      await fieldLocator(page, comment).evaluate((field) =>
        field.addEventListener("change", () => {
          const status = document.getElementById("comment-sr-summary");
          const current = status.textContent;
          status.textContent = current;
        }),
      );
      await expect(expectStatusOnceAfterLeaving(page, comment)).rejects.toThrow(
        /Status writes after Tab/,
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the code field's checks run with one shared debounce that
   * writes the final summary once typing pauses.
   * Expected: the repeat check accepts the single write, so its failure on
   * the shipped script comes from the repeated writes.
   */
  test(
    "[VL-L02] A status written once after typing pauses passes the repeat check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await installSharedDebounce(page, 1);
      await openPaused(page, openValidation, code);
      await expectOneSummaryAfterTyping(page, code);
    },
  );
});
