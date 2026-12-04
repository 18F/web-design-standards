import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { expectFocus, focusedId, pressTimes } from "#support/focus.mjs";
import {
  expectNoContextChange,
  observePageContext,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import {
  checkedCount,
  isChecked,
  radioIds,
} from "#components/usa-radio/example.mjs";

/**
 * The radio `id` has focus and is the one selected radio, as the accessibility
 * tree also reports.
 */
async function expectSelection(page, id) {
  await expectFocus(page, id);
  expect(await page.locator(`input[id="${id}"]`).isChecked()).toBe(true);
  expect(await checkedCount(page)).toBe(1);
  expect(await page.locator(`input[id="${id}"]`).ariaSnapshot()).toContain(
    "[checked]",
  );
}

/**
 * Presses `key` once per id and expects each id in turn to hold focus and the
 * sole selection.
 */
async function expectSelectionSequence(page, key, ids) {
  for (const id of ids) {
    await page.keyboard.press(key);
    await expectSelection(page, id);
  }
}

async function expectEachRadioDisabled(page, ids) {
  for (const id of ids) {
    expect(await page.locator(`#${id}`).isDisabled()).toBe(true);
  }
}

/**
 * Test-only state seed: selects the middle radio so every arrow direction is
 * meaningful even when native groups do not wrap. No product fixture or event
 * handling is changed.
 */
async function seedMiddleSelection(page, id) {
  await page.locator(`#${id}`).evaluate((input) => {
    input.checked = true;
  });
}

describe("default variant", () => {
  const [truth, douglass, washington] = radioIds("default");

  test("[RB-K01] Tab enters the selected radio and leaves the group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectSelection(page, truth);
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
  });

  test("[RB-K01] Shift+Tab enters the selected radio and leaves the group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    await expectSelection(page, truth);
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
  });

  test("[RB-K02] ArrowRight moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await expectSelectionSequence(page, "ArrowRight", [douglass, washington]);
  });

  test("[RB-K02] ArrowDown moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await expectSelectionSequence(page, "ArrowDown", [douglass, washington]);
  });

  test("[RB-K02] ArrowLeft moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await pressTimes(page, "ArrowRight", 2);
    await expectSelection(page, washington);
    await expectSelectionSequence(page, "ArrowLeft", [douglass, truth]);
  });

  test("[RB-K02] ArrowUp moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await pressTimes(page, "ArrowRight", 2);
    await expectSelection(page, washington);
    await expectSelectionSequence(page, "ArrowUp", [douglass, truth]);
  });

  /**
   * Scenario: Tab to the selected first default radio, then press ArrowRight
   * three times; the disabled last option sits after the third.
   * Expected: selection moves to the second and third options, then wraps past
   * the disabled option back to the first.
   */
  test(
    "[RB-K03] ArrowRight moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowRight", [
        douglass,
        washington,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first default radio, then press ArrowDown
   * three times; the disabled last option sits after the third.
   * Expected: selection moves to the second and third options, then wraps past
   * the disabled option back to the first.
   */
  test(
    "[RB-K03] ArrowDown moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowDown", [
        douglass,
        washington,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first default radio, then press ArrowLeft
   * three times; the last option is disabled.
   * Expected: selection wraps past the disabled option to the third, then moves
   * to the second and back to the first.
   */
  test(
    "[RB-K03] ArrowLeft moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowLeft", [
        washington,
        douglass,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first default radio, then press ArrowUp three
   * times; the last option is disabled.
   * Expected: selection wraps past the disabled option to the third, then moves
   * to the second and back to the first.
   */
  test(
    "[RB-K03] ArrowUp moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowUp", [
        washington,
        douglass,
        truth,
      ]);
    },
  );

  /**
   * expectNoContextChange checks the URL, document focus and window requests.
   * Its document.hasFocus() check cannot fail under Playwright, which
   * emulates focus per page; the native reader lanes observe real document
   * focus. The no-request check is a stricter project expectation: it also
   * rejects requests a popup blocker prevents, so such a failure alone is not a
   * conformance verdict.
   */
  describe("browsing context", () => {
    test("[RB-K06] Focus leaves the page context unchanged", async ({
      page,
      openRadio,
    }) => {
      await observeWindowRequests(page);
      await openRadio("default");
      await expectNoContextChange(page, async () => {
        await pressTimes(page, "Tab", 2);
        await expectSelection(page, truth);
      });
    });

    test("[RB-K06] Selection leaves the page context unchanged", async ({
      page,
      openRadio,
    }) => {
      await observeWindowRequests(page);
      await openRadio("default");
      await expectNoContextChange(page, async () => {
        await pressTimes(page, "Tab", 2);
        await expectSelection(page, truth);
        await page.keyboard.press("ArrowRight");
        await expectSelection(page, douglass);
        expect(await isChecked(page, truth)).toBe(false);
        expect(await isChecked(page, washington)).toBe(false);
      });
    });

    /**
     * Scenario: a script opens and immediately closes a window when the first
     * radio receives focus; Tab to it.
     * Expected: the window observer counts one request.
     */
    test(
      "[RB-K06] A transient window opened on focus fails the context check",
      { tags: ["control"] },
      async ({ page, openRadio }) => {
        await observeWindowRequests(page);
        await openRadio("default");
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(page.locator(`#${truth}`), "focus");
        await pressTimes(page, "Tab", 2);
        expect(await windowRequests(page)).toBe(1);
      },
    );

    /**
     * Scenario: a script opens and immediately closes a window when the second
     * radio changes; Tab into the group and press ArrowRight.
     * Expected: the window observer counts one request.
     */
    test(
      "[RB-K06] A transient window opened on change fails the context check",
      { tags: ["control"] },
      async ({ page, openRadio }) => {
        await observeWindowRequests(page);
        await openRadio("default");
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(page.locator(`#${douglass}`), "change");
        await pressTimes(page, "Tab", 2);
        await page.keyboard.press("ArrowRight");
        expect(await windowRequests(page)).toBe(1);
      },
    );

    /**
     * Scenario: a script opens a noopener window when the second radio changes;
     * Tab into the group and press ArrowRight.
     * Expected: window.open returns null, as HTML permits for a noopener
     * window, and the window observer still counts one request.
     * Source:
     * https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-open-dev
     */
    test(
      "[RB-K06] A noopener window whose open call returns null fails the context check",
      { tags: ["control"] },
      async ({ page, openRadio }) => {
        await observeWindowRequests(page);
        await openRadio("default");
        await page.locator(`#${douglass}`).evaluate((input) => {
          input.addEventListener(
            "change",
            () => {
              window.radioPopupReturn = window.open(
                "about:blank",
                "_blank",
                "noopener",
              );
            },
            { once: true },
          );
        });
        await pressTimes(page, "Tab", 2);
        const [popup] = await Promise.all([
          page.context().waitForEvent("page"),
          page.keyboard.press("ArrowRight"),
        ]);
        try {
          expect(await page.evaluate(() => window.radioPopupReturn)).toBeNull();
          expect(await windowRequests(page)).toBe(1);
        } finally {
          await popup.close();
        }
      },
    );

    /**
     * Scenario: a script pushes a same-URL history entry when the second radio
     * changes; Tab into the group and press ArrowRight.
     * Expected: the URL comparison sees no change, but the frame navigation
     * observer records the entry.
     * Source:
     * https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-history-pushstate
     */
    test(
      "[RB-K06] A same-URL history entry on change fails the context check",
      { tags: ["control"] },
      async ({ page, openRadio }) => {
        await observeWindowRequests(page);
        await openRadio("default");
        await page.locator(`#${douglass}`).evaluate((input) => {
          input.addEventListener(
            "change",
            () => window.history.pushState(null, "", window.location.href),
            { once: true },
          );
        });
        await pressTimes(page, "Tab", 2);
        const observed = await observePageContext(page, () =>
          Promise.all([
            page.waitForEvent("framenavigated"),
            page.keyboard.press("ArrowRight"),
          ]),
        );
        expect(observed.url).toBe(observed.initialURL);
        expect(observed.navigations).toEqual([observed.initialURL]);
        expect(observed.windowRequests).toBe(0);
        expect(observed.pages).toEqual([page]);
      },
    );

    /**
     * Scenario: a script clicks a target=_blank link when the second radio
     * changes; Tab into the group and press ArrowRight.
     * Expected: the window.open counter stays at zero, but the new-page and
     * page-list observers record the opened page.
     * Source:
     * https://html.spec.whatwg.org/multipage/links.html#following-hyperlinks-2
     */
    test(
      "[RB-K06] A link opened in a new window on change fails the context check",
      { tags: ["control"] },
      async ({ page, openRadio }) => {
        await observeWindowRequests(page);
        await openRadio("default");
        await page.locator(`#${douglass}`).evaluate((input) => {
          input.addEventListener(
            "change",
            () => {
              const link = document.createElement("a");
              link.href = "about:blank";
              link.target = "_blank";
              link.click();
            },
            { once: true },
          );
        });
        await pressTimes(page, "Tab", 2);
        const observed = await observePageContext(page, () =>
          Promise.all([
            page.context().waitForEvent("page"),
            page.keyboard.press("ArrowRight"),
          ]),
        );
        try {
          expect(observed.url).toBe(observed.initialURL);
          expect(observed.windowRequests).toBe(0);
          expect(observed.opened).toHaveLength(1);
          expect(observed.pages).toHaveLength(2);
          expect(observed.pages).toContain(observed.opened[0]);
        } finally {
          await Promise.all(observed.opened.map((popup) => popup.close()));
        }
      },
    );
  });
});

describe("tile variant", () => {
  const [truth, douglass, washington] = radioIds("tile");

  test("[RB-K01] Tab enters the selected radio and leaves the group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectSelection(page, truth);
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
  });

  test("[RB-K01] Shift+Tab enters the selected radio and leaves the group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    await expectSelection(page, truth);
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
  });

  test("[RB-K02] ArrowRight moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await expectSelectionSequence(page, "ArrowRight", [douglass, washington]);
  });

  test("[RB-K02] ArrowDown moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await expectSelectionSequence(page, "ArrowDown", [douglass, washington]);
  });

  test("[RB-K02] ArrowLeft moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await pressTimes(page, "ArrowRight", 2);
    await expectSelection(page, washington);
    await expectSelectionSequence(page, "ArrowLeft", [douglass, truth]);
  });

  test("[RB-K02] ArrowUp moves the sole selection between enabled radios", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 2);
    await expectSelection(page, truth);
    await pressTimes(page, "ArrowRight", 2);
    await expectSelection(page, washington);
    await expectSelectionSequence(page, "ArrowUp", [douglass, truth]);
  });

  /**
   * Scenario: Tab to the selected first tile radio, then press ArrowRight three
   * times; the disabled last option sits after the third.
   * Expected: selection moves to the second and third options, then wraps past
   * the disabled option back to the first.
   */
  test(
    "[RB-K03] ArrowRight moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowRight", [
        douglass,
        washington,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first tile radio, then press ArrowDown three
   * times; the disabled last option sits after the third.
   * Expected: selection moves to the second and third options, then wraps past
   * the disabled option back to the first.
   */
  test(
    "[RB-K03] ArrowDown moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowDown", [
        douglass,
        washington,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first tile radio, then press ArrowLeft three
   * times; the last option is disabled.
   * Expected: selection wraps past the disabled option to the third, then moves
   * to the second and back to the first.
   */
  test(
    "[RB-K03] ArrowLeft moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowLeft", [
        washington,
        douglass,
        truth,
      ]);
    },
  );

  /**
   * Scenario: Tab to the selected first tile radio, then press ArrowUp three
   * times; the last option is disabled.
   * Expected: selection wraps past the disabled option to the third, then moves
   * to the second and back to the first.
   */
  test(
    "[RB-K03] ArrowUp moves the selection and wraps past the disabled radio",
    { tags: ["RB-WEBKIT-WRAP"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, truth);
      await expectSelectionSequence(page, "ArrowUp", [
        washington,
        douglass,
        truth,
      ]);
    },
  );

  describe("browsing context", () => {
    test("[RB-K06] Focus leaves the page context unchanged", async ({
      page,
      openRadio,
    }) => {
      await observeWindowRequests(page);
      await openRadio("tile");
      await expectNoContextChange(page, async () => {
        await pressTimes(page, "Tab", 2);
        await expectSelection(page, truth);
      });
    });

    test("[RB-K06] Selection leaves the page context unchanged", async ({
      page,
      openRadio,
    }) => {
      await observeWindowRequests(page);
      await openRadio("tile");
      await expectNoContextChange(page, async () => {
        await pressTimes(page, "Tab", 2);
        await expectSelection(page, truth);
        await page.keyboard.press("ArrowRight");
        await expectSelection(page, douglass);
        expect(await isChecked(page, truth)).toBe(false);
        expect(await isChecked(page, washington)).toBe(false);
      });
    });
  });
});

describe("disabled variant", () => {
  const ids = radioIds("disabled");
  const [truth] = ids;

  test("[RB-K07] Tab and Shift+Tab skip an all-disabled group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    await expectEachRadioDisabled(page, ids);
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
    expect(await isChecked(page, truth)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });
});

describe("disabled tile variant", () => {
  const ids = radioIds("disabled-tile");
  const [truth] = ids;

  test("[RB-K07] Tab and Shift+Tab skip an all-disabled group", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    await expectEachRadioDisabled(page, ids);
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
    expect(await isChecked(page, truth)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });
});

/**
 * The aria-disabled tests stay tagged until Space, the arrow keys and label
 * activation all preserve the selection in the standard and tile variants.
 */
describe("aria-disabled variant", () => {
  const [truth, douglass] = radioIds("aria-disabled");

  /**
   * Scenario: in the aria-disabled default group, clear the shipped selection
   * so no radio is checked, then Tab to the first radio and press Space.
   * Expected: no radio becomes checked.
   */
  test(
    "[RB-K08] Space leaves an unchecked aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      expect(await isChecked(page, truth)).toBe(true);
      // Test-only state seed. No product fixture or event handling is changed.
      await page.locator(`#${truth}`).evaluate((input) => {
        input.checked = false;
      });
      expect(await checkedCount(page)).toBe(0);
      await pressTimes(page, "Tab", 2);
      await expectFocus(page, truth);
      await page.keyboard.press("Space");
      expect(await checkedCount(page)).toBe(0);
    },
  );

  /**
   * Scenario: in the aria-disabled default group, seed the second radio as
   * selected, Tab to it and press ArrowRight.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowRight leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowRight");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled default group, seed the second radio as
   * selected, Tab to it and press ArrowDown.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowDown leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowDown");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled default group, seed the second radio as
   * selected, Tab to it and press ArrowLeft.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowLeft leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowLeft");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled default group, seed the second radio as
   * selected, Tab to it and press ArrowUp.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowUp leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowUp");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );
});

describe("aria-disabled tile variant", () => {
  const [truth, douglass] = radioIds("aria-disabled-tile");

  /**
   * Scenario: in the aria-disabled tile group, clear the shipped selection so
   * no radio is checked, then Tab to the first radio and press Space.
   * Expected: no radio becomes checked.
   */
  test(
    "[RB-K08] Space leaves an unchecked aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      expect(await isChecked(page, truth)).toBe(true);
      // Test-only state seed. No product fixture or event handling is changed.
      await page.locator(`#${truth}`).evaluate((input) => {
        input.checked = false;
      });
      expect(await checkedCount(page)).toBe(0);
      await pressTimes(page, "Tab", 2);
      await expectFocus(page, truth);
      await page.keyboard.press("Space");
      expect(await checkedCount(page)).toBe(0);
    },
  );

  /**
   * Scenario: in the aria-disabled tile group, seed the second radio as
   * selected, Tab to it and press ArrowRight.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowRight leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowRight");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled tile group, seed the second radio as
   * selected, Tab to it and press ArrowDown.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowDown leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowDown");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled tile group, seed the second radio as
   * selected, Tab to it and press ArrowLeft.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowLeft leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowLeft");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );

  /**
   * Scenario: in the aria-disabled tile group, seed the second radio as
   * selected, Tab to it and press ArrowUp.
   * Expected: the second radio stays the only selected option.
   */
  test(
    "[RB-K08] ArrowUp leaves a middle-selected aria-disabled group unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await seedMiddleSelection(page, douglass);
      await pressTimes(page, "Tab", 2);
      await expectSelection(page, douglass);
      await page.keyboard.press("ArrowUp");
      expect(await isChecked(page, truth)).toBe(false);
      expect(await isChecked(page, douglass)).toBe(true);
      expect(await checkedCount(page)).toBe(1);
    },
  );
});

describe("unselected variant", () => {
  const [truth, , washington] = radioIds("unselected");

  test("[RB-K04] Space selects an unselected radio but cannot clear it", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    expect(await checkedCount(page)).toBe(0);
    await pressTimes(page, "Tab", 2);
    await expectFocus(page, truth);
    await page.keyboard.press("Space");
    await expectSelection(page, truth);
    await page.keyboard.press("Space");
    await expectSelection(page, truth);
  });

  test("[RB-K05] Tab leaves the unselected group unselected", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    expect(await checkedCount(page)).toBe(0);
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectFocus(page, truth);
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
    expect(await checkedCount(page)).toBe(0);
  });

  test("[RB-K05] Shift+Tab leaves the unselected group unselected", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    expect(await checkedCount(page)).toBe(0);
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    // Shift+Tab into an unselected native group can reach its first or last
    // enabled radio.
    expect([truth, washington]).toContain(await focusedId(page));
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
    expect(await checkedCount(page)).toBe(0);
  });
});

describe("unselected tile variant", () => {
  const [truth, , washington] = radioIds("unselected-tile");

  test("[RB-K04] Space selects an unselected radio but cannot clear it", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    expect(await checkedCount(page)).toBe(0);
    await pressTimes(page, "Tab", 2);
    await expectFocus(page, truth);
    await page.keyboard.press("Space");
    await expectSelection(page, truth);
    await page.keyboard.press("Space");
    await expectSelection(page, truth);
  });

  test("[RB-K05] Tab leaves the unselected group unselected", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    expect(await checkedCount(page)).toBe(0);
    await page.keyboard.press("Tab");
    await expectFocus(page, "before-radio");
    await page.keyboard.press("Tab");
    await expectFocus(page, truth);
    await page.keyboard.press("Tab");
    await expectFocus(page, "after-radio");
    expect(await checkedCount(page)).toBe(0);
  });

  test("[RB-K05] Shift+Tab leaves the unselected group unselected", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    expect(await checkedCount(page)).toBe(0);
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, "after-radio");
    await page.keyboard.press("Shift+Tab");
    // Shift+Tab into an unselected native group can reach its first or last
    // enabled radio.
    expect([truth, washington]).toContain(await focusedId(page));
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "before-radio");
    expect(await checkedCount(page)).toBe(0);
  });
});
