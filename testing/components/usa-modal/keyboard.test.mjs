import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { activeMatches } from "#support/focus.mjs";
import {
  closeButton,
  comboInput,
  dateButton,
  dateInput,
  expectClosedAt,
  expectFocusOrder,
  expectOpen,
  footerAction,
  openCount,
  openWithKey,
  opener,
  tabWithinDialog,
  wrapper,
} from "#components/usa-modal/dialog.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";

/**
 * Each closing control, with each activation key, on a fresh page: the dialog
 * closes and focus returns to the opener.
 */
async function expectEachCloserWorks(page, openModal, variant, closers) {
  for (const selector of closers)
    for (const key of ["Space", "Enter"]) {
      await openModal(variant);
      await openWithKey(page);
      await tabWithinDialog(page, selector);
      await page.keyboard.press(key);
      await expectClosedAt(page);
    }
}

/**
 * Counts window.open requests (see observeWindowRequests) and form
 * submissions from the next page load on.
 */
async function observeContextChanges(page) {
  await observeWindowRequests(page);
  await page.addInitScript(() => {
    window.modalSubmissions = 0;
    document.addEventListener(
      "submit",
      () => {
        window.modalSubmissions += 1;
      },
      true,
    );
  });
}

/**
 * Runs `steps`, then expects no navigation, no new window or window request,
 * document focus kept, no form submission, and the dialog open.
 */
async function expectNoDialogContextChange(page, steps) {
  await expectNoContextChange(page, steps);
  expect(await page.evaluate(() => window.modalSubmissions)).toBe(0);
  await expectOpen(page);
}

describe("default variant", () => {
  /**
   * Scenario: Tab to the opener and press Enter.
   * Expected: the dialog opens and focus moves to its first footer action,
   * the documented default target.
   */
  test("[MD-K01] Enter on the opener opens the dialog and focuses the first footer action", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openWithKey(page, "Enter");
    expect(await activeMatches(page, footerAction(1))).toBe(true);
  });

  test("[MD-K02] Space and Enter on each action and the close button close the dialog and refocus the opener", async ({
    page,
    openModal,
  }) => {
    await expectEachCloserWorks(page, openModal, "default", [
      footerAction(1),
      footerAction(2),
      closeButton,
    ]);
  });

  /**
   * Scenario: from the first footer action, press Tab (or Shift+Tab) through
   * the open dialog twice around.
   * Expected: focus visits every control in order and wraps inside the dialog,
   * never reaching the page behind it.
   */
  test("[MD-K03] Tab visits every dialog control in order and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openWithKey(page);
    await expectFocusOrder(page, "Tab", [
      footerAction(2),
      closeButton,
      footerAction(1),
      footerAction(2),
      closeButton,
      footerAction(1),
    ]);
  });

  test("[MD-K03] Shift+Tab visits every dialog control in reverse order and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openWithKey(page);
    await expectFocusOrder(page, "Shift+Tab", [
      closeButton,
      footerAction(2),
      footerAction(1),
      closeButton,
      footerAction(2),
      footerAction(1),
    ]);
  });

  /**
   * Scenario: press Escape in the open dialog.
   * Expected: the dialog closes and focus returns to the opener (APG dialog
   * pattern).
   */
  test("[MD-K04] Escape closes the dialog and returns focus to the opener", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openWithKey(page);
    await page.keyboard.press("Escape");
    await expectClosedAt(page);
  });

  /**
   * Scenario: the opener is a link that USWDS gives role=button.
   * Expected: Space opens the dialog, as it would for a native button.
   */
  test("[MD-K11] Space on the opener opens the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await openWithKey(page, "Space");
    expect(await page.locator(opener).getAttribute("role")).toBe("button");
  });

  /**
   * Scenario: Tab onto the opener, open the dialog, then Tab through it.
   * Expected: focus alone never opens the dialog or changes context, and
   * moving focus inside the open dialog keeps it open on the same page.
   */
  test("[MD-K10] Focusing the opener and moving focus inside the dialog change no context", async ({
    page,
    openModal,
  }) => {
    await observeContextChanges(page);
    await openModal("default");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(await activeMatches(page, opener)).toBe(true);
    expect(await openCount(page)).toBe(0);
    await page.keyboard.press("Enter");
    await expectNoDialogContextChange(page, async () => {
      await tabWithinDialog(page, closeButton);
      await tabWithinDialog(page, footerAction(2));
    });
  });
});

describe("large variant", () => {
  test("[MD-K01] Enter on the opener opens the dialog and focuses the first footer action", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await openWithKey(page, "Enter");
    expect(await activeMatches(page, footerAction(1))).toBe(true);
  });

  test("[MD-K02] Space and Enter on each action and the close button close the dialog and refocus the opener", async ({
    page,
    openModal,
  }) => {
    await expectEachCloserWorks(page, openModal, "large", [
      footerAction(1),
      footerAction(2),
      closeButton,
    ]);
  });

  test("[MD-K03] Tab visits every dialog control in order and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await openWithKey(page);
    await expectFocusOrder(page, "Tab", [
      footerAction(2),
      closeButton,
      footerAction(1),
      footerAction(2),
      closeButton,
      footerAction(1),
    ]);
  });

  test("[MD-K03] Shift+Tab visits every dialog control in reverse order and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await openWithKey(page);
    await expectFocusOrder(page, "Shift+Tab", [
      closeButton,
      footerAction(2),
      footerAction(1),
      closeButton,
      footerAction(2),
      footerAction(1),
    ]);
  });

  test("[MD-K04] Escape closes the dialog and returns focus to the opener", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await openWithKey(page);
    await page.keyboard.press("Escape");
    await expectClosedAt(page);
  });

  test("[MD-K11] Space on the opener opens the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await openWithKey(page, "Space");
  });
});

describe("forced-action variant", () => {
  test("[MD-K01] Enter on the opener opens the dialog and focuses the first footer action", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openWithKey(page, "Enter");
    expect(await activeMatches(page, footerAction(1))).toBe(true);
    expect(await page.locator(closeButton).count()).toBe(0);
  });

  test("[MD-K02] Space and Enter on each choice close the dialog and return focus to the opener", async ({
    page,
    openModal,
  }) => {
    await expectEachCloserWorks(page, openModal, "forced-action", [
      footerAction(1),
      footerAction(2),
    ]);
  });

  test("[MD-K03] Tab moves between the two choices and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openWithKey(page);
    await expectFocusOrder(page, "Tab", [
      footerAction(2),
      footerAction(1),
      footerAction(2),
      footerAction(1),
    ]);
  });

  test("[MD-K03] Shift+Tab moves between the two choices and wraps inside the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openWithKey(page);
    await expectFocusOrder(page, "Shift+Tab", [
      footerAction(2),
      footerAction(1),
      footerAction(2),
      footerAction(1),
    ]);
  });

  /**
   * Scenario: press Escape in the forced-action dialog, then make a choice.
   * Expected: Escape leaves the dialog open with focus inside it, because the
   * user must choose. The choice closes it and returns focus to the opener.
   */
  test("[MD-K05] Escape leaves the dialog open and a choice then closes it", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openWithKey(page);
    await page.keyboard.press("Escape");
    await expectOpen(page);
    await tabWithinDialog(page, footerAction(2));
    await page.keyboard.press("Enter");
    await expectClosedAt(page);
  });

  test("[MD-K11] Space on the opener opens the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await openWithKey(page, "Space");
  });
});

describe("nested-form variant", () => {
  test("[MD-K01] Enter on the opener opens the dialog and focuses the first footer action", async ({
    page,
    openModal,
  }) => {
    await openModal("nested-form");
    await openWithKey(page, "Enter");
    expect(await activeMatches(page, footerAction(1))).toBe(true);
  });

  test("[MD-K02] Space and Enter on each action and the close button close the dialog and refocus the opener", async ({
    page,
    openModal,
  }) => {
    await expectEachCloserWorks(page, openModal, "nested-form", [
      footerAction(1),
      footerAction(2),
      closeButton,
    ]);
  });

  /**
   * Scenario: open the dialog from the keyboard, which focuses the first
   * footer action, then press Tab six times.
   * Expected: focus visits the second footer action, the close button, the
   * date field, the calendar button, the combo box field and wraps back to
   * the first footer action, with the dialog open throughout.
   */
  test(
    "[MD-K03] Tab visits every dialog control in order, including the date and combo box, and wraps",
    { tags: ["MD-NESTED-FOCUS-TRAP"] },
    async ({ page, openModal }) => {
      await openModal("nested-form");
      await openWithKey(page);
      await expectFocusOrder(page, "Tab", [
        footerAction(2),
        closeButton,
        dateInput,
        dateButton,
        comboInput,
        footerAction(1),
      ]);
    },
  );

  /**
   * Scenario: open the dialog from the keyboard, which focuses the first
   * footer action, then press Shift+Tab six times.
   * Expected: focus wraps to the combo box field, then visits the calendar
   * button, the date field, the close button, the second footer action and
   * the first footer action, with the dialog open throughout.
   */
  test(
    "[MD-K03] Shift+Tab visits every dialog control in reverse, including the date and combo box, and wraps",
    { tags: ["MD-NESTED-FOCUS-TRAP"] },
    async ({ page, openModal }) => {
      await openModal("nested-form");
      await openWithKey(page);
      await expectFocusOrder(page, "Shift+Tab", [
        comboInput,
        dateButton,
        dateInput,
        closeButton,
        footerAction(2),
        footerAction(1),
      ]);
    },
  );

  test("[MD-K04] Escape closes the dialog and returns focus to the opener", async ({
    page,
    openModal,
  }) => {
    await openModal("nested-form");
    await openWithKey(page);
    await page.keyboard.press("Escape");
    await expectClosedAt(page);
  });

  test("[MD-K11] Space on the opener opens the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("nested-form");
    await openWithKey(page, "Space");
  });

  test("[MD-K10] Focusing and typing in the date and combo box fields change no context", async ({
    page,
    openModal,
  }) => {
    await observeContextChanges(page);
    await openModal("nested-form");
    await openWithKey(page);
    await expectNoDialogContextChange(page, async () => {
      await tabWithinDialog(page, dateInput, "Shift+Tab");
      await page.keyboard.type("06/15/2026");
      expect(await page.locator(dateInput).inputValue()).toBe("06/15/2026");
      await tabWithinDialog(page, comboInput);
      await page.keyboard.type("Box");
      expect(await page.locator(comboInput).inputValue()).toBe("Box");
    });
  });
});

/**
 * Scenario: a consumer page has a second opener for the same dialog.
 * Expected: closing returns focus to whichever opener was used.
 */
describe("consumer multiple openers example", () => {
  test("[MD-K06] Closing returns focus to whichever of the two openers opened the dialog", async ({
    page,
    openModal,
  }) => {
    await openModal("multiple-openers");
    await openWithKey(page);
    await page.keyboard.press("Enter");
    await expectClosedAt(page, `${opener}:not(#second-opener)`);
    await page.keyboard.press("Tab");
    expect(await activeMatches(page, "#second-opener")).toBe(true);
    await page.keyboard.press("Enter");
    await expectOpen(page);
    await page.keyboard.press("Escape");
    await expectClosedAt(page, "#second-opener");
  });
});

/**
 * Scenario: the consumer marks a dialog element with data-focus.
 * Expected: opening focuses that element instead of the first footer action.
 */
describe("consumer long content example", () => {
  test("[MD-K07] Opening focuses the heading marked with data-focus", async ({
    page,
    openModal,
  }) => {
    await openModal("long-content");
    await openWithKey(page);
    expect(await activeMatches(page, `${wrapper} .usa-modal__heading`)).toBe(
      true,
    );
  });
});

describe("consumer delete request example", () => {
  test("[MD-K07] Opening focuses the Cancel action marked with data-focus", async ({
    page,
    openModal,
  }) => {
    await openModal("delete-request");
    await openWithKey(page);
    expect(await activeMatches(page, "#cancel-delete")).toBe(true);
  });
});

describe("consumer removed opener example", () => {
  /**
   * Scenario: the page removes the opener while the dialog is open, then the
   * user closes the dialog with the second footer action.
   * Expected: the dialog closes, the page behind is exposed again and focus
   * lands on, or one Tab reaches, the control after the removed opener, so
   * the user can continue.
   */
  test(
    "[MD-K12] Closing leads focus to the control after the removed opener",
    { tags: ["MD-REMOVED-OPENER-FOCUS-LOST"] },
    async ({ page, openModal }) => {
      await openModal("removed-opener");
      await openWithKey(page);
      await page.locator(opener).evaluate((element) => element.remove());
      await tabWithinDialog(page, footerAction(2));
      await page.keyboard.press("Enter");
      expect(await openCount(page)).toBe(0);
      expect(await page.locator("main").getAttribute("aria-hidden")).toBeNull();
      if (!(await activeMatches(page, "#continue-editing")))
        await page.keyboard.press("Tab");
      expect(await activeMatches(page, "#continue-editing")).toBe(true);
    },
  );
});
