import { describe } from "vitest";
import { test, expect } from "#components/usa-pagination/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  expectKeyLeavesToSentinel,
  expectShiftTabThroughControls,
} from "#support/focus.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  clicks,
  controlAt,
  focusedControl,
  shownItems,
  walkControls,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Scenario: Tab from the sentinel before the paginations through every
 * control the layout shows, then once more.
 * Expected: each press reaches the next control in document order, skipping
 * the overflow items, and the last press leaves for the sentinel after the
 * paginations.
 */
async function expectTabOrder(page, variant) {
  await walkControls(page, variant);
  await expectKeyLeavesToSentinel(page, "Tab", {
    name: "pagination",
    noun: "control",
  });
}

/**
 * Scenario: Shift+Tab from the sentinel after the paginations through every
 * control the layout shows, then once more.
 * Expected: each press reaches the previous control in document order, and
 * the last press leaves for the sentinel before the paginations.
 */
async function expectReverseTabOrder(page, variant) {
  const controls = await shownItems(page, variant, { controlsOnly: true });
  await expectShiftTabThroughControls(page, {
    name: "pagination",
    count: controls.length,
    focused: focusedControl,
    expected: (index) => ({
      nav: controls[index].nav,
      position: controls[index].position,
    }),
    describe: (index) =>
      `"${controls[index].label}" in navigation ${controls[index].nav + 1}`,
    noun: "control",
  });
}

/**
 * Scenario: Tab to each control in turn and press `key`.
 * Expected: each press activates the focused control once, and focus stays
 * on it.
 */
async function expectKeyActivates(page, variant, key) {
  const activated = [];
  await walkControls(page, variant, async (control, index) => {
    activated.push(control.label);
    await page.keyboard.press(key);
    expect(
      await clicks(page),
      `${key} must activate control ${index + 1}, "${control.label}", once`,
    ).toEqual(activated);
    expect(
      await focusedControl(page),
      `Focus must stay on control ${index + 1}, "${control.label}"`,
    ).toEqual({ nav: control.nav, position: control.position });
  });
}

/**
 * Scenario: Tab through every control, observing the page context.
 * Expected: focus alone opens no window and changes neither the URL nor the
 * document.
 */
async function expectFocusKeepsContext(page, variant) {
  await expectNoContextChange(page, () => walkControls(page, variant));
}

describe("default variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectTabOrder(page, "default");
  });

  test("[PG-K01-narrow] Tab reaches every page in order and then leaves at 320px", async ({
    page,
    openPagination,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openPagination("default");
    await expectTabOrder(page, "default");
  });

  test("[PG-K02] Shift+Tab reaches every control in reverse order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectKeyActivates(page, "default", "Enter");
  });

  test("[PG-K05] Focusing each control leaves the page context unchanged", async ({
    page,
    openPagination,
  }) => {
    await observeWindowRequests(page);
    await openPagination("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("unbounded variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectTabOrder(page, "unbounded");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectKeyActivates(page, "unbounded", "Enter");
  });
});

describe("buttons variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectTabOrder(page, "buttons");
  });

  test("[PG-K01-narrow] Tab reaches every page in order and then leaves at 320px", async ({
    page,
    openPagination,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openPagination("buttons");
    await expectTabOrder(page, "buttons");
  });

  test("[PG-K02] Shift+Tab reaches every control in reverse order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectReverseTabOrder(page, "buttons");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectKeyActivates(page, "buttons", "Enter");
  });

  test("[PG-K04] Space activates each focused button once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectKeyActivates(page, "buttons", "Space");
  });

  test("[PG-K05] Focusing each control leaves the page context unchanged", async ({
    page,
    openPagination,
  }) => {
    await observeWindowRequests(page);
    await openPagination("buttons");
    await expectFocusKeepsContext(page, "buttons");
  });
});

describe("spanish variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectTabOrder(page, "spanish");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectKeyActivates(page, "spanish", "Enter");
  });
});

describe("spanish-unbounded variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectTabOrder(page, "spanish-unbounded");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectKeyActivates(page, "spanish-unbounded", "Enter");
  });
});

describe("test variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectTabOrder(page, "test");
  });

  test("[PG-K01-narrow] Tab reaches every page in order and then leaves at 320px", async ({
    page,
    openPagination,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openPagination("test");
    await expectTabOrder(page, "test");
  });

  test("[PG-K02] Shift+Tab reaches every control in reverse order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectReverseTabOrder(page, "test");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectKeyActivates(page, "test", "Enter");
  });

  test("[PG-K05] Focusing each control leaves the page context unchanged", async ({
    page,
    openPagination,
  }) => {
    await observeWindowRequests(page);
    await openPagination("test");
    await expectFocusKeepsContext(page, "test");
  });
});

describe("test-elements variant", () => {
  test("[PG-K01] Tab reaches every control in order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectTabOrder(page, "test-elements");
  });

  test("[PG-K02] Shift+Tab reaches every control in reverse order and then leaves", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectReverseTabOrder(page, "test-elements");
  });

  test("[PG-K03] Enter activates each focused control once", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectKeyActivates(page, "test-elements", "Enter");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: take page 9 out of the Tab order, then run the Tab order
   * check.
   * Expected: the check rejects the third press, which skips that link.
   */
  test("[PG-K01] A page link out of the Tab order fails the Tab order check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await controlAt(page, { nav: 0, position: 2 }).evaluate((link) =>
      link.setAttribute("tabindex", "-1"),
    );
    await expect(expectTabOrder(page, "default")).rejects.toThrow(
      /Tab 3 must reach "Page 9" in navigation 1/,
    );
  });

  /**
   * Scenario: make the current page swallow Shift+Tab, then run the reverse
   * order check.
   * Expected: the check rejects the press that stays on that button.
   */
  test("[PG-K02] A button that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await controlAt(page, { nav: 0, position: 3 }).evaluate((button) =>
      button.addEventListener("keydown", (event) => {
        if (event.key === "Tab" && event.shiftKey) event.preventDefault();
      }),
    );
    await expect(expectReverseTabOrder(page, "buttons")).rejects.toThrow(
      /Shift\+Tab 5 must reach "Page 9" in navigation 1/,
    );
  });

  /**
   * Scenario: make page 11 cancel Enter, then run the Enter activation
   * check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[PG-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await controlAt(page, { nav: 0, position: 4 }).evaluate((link) =>
      link.addEventListener("keydown", (event) => {
        if (event.key === "Enter") event.preventDefault();
      }),
    );
    await expect(expectKeyActivates(page, "default", "Enter")).rejects.toThrow(
      'Enter must activate control 5, "Page 11", once',
    );
  });

  /**
   * Scenario: make the next arrow cancel Space, then run the Space
   * activation check.
   * Expected: the check rejects that button, which Space no longer
   * activates.
   */
  test("[PG-K04] A button that cancels Space fails the Space activation check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await controlAt(page, { nav: 0, position: 6 }).evaluate((button) =>
      button.addEventListener("keyup", (event) => {
        if (event.key === " ") event.preventDefault();
      }),
    );
    await expect(expectKeyActivates(page, "buttons", "Space")).rejects.toThrow(
      'Space must activate control 7, "Next page", once',
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * current page receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[PG-K05] A transient window opened on focus fails the context check", async ({
    page,
    openPagination,
  }) => {
    await observeWindowRequests(page);
    await openPagination("default");
    await openTransientWindowOn(
      controlAt(page, { nav: 0, position: 3 }),
      "focus",
    );
    await expect(expectFocusKeepsContext(page, "default")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
