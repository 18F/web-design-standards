import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import {
  expectFocus,
  expectFocusSequence,
  pressTimes,
} from "#support/focus.mjs";
import {
  observePageContext,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import {
  defaultIds,
  isChecked,
  tileIds,
} from "#components/usa-checkbox/example.mjs";

const douglassInput = (page) =>
  page.locator('input[value="frederick-douglass"]');

/**
 * Runs `action` and expects it to open no additional browsing context.
 * Navigation and sibling values are checked separately. The
 * document.hasFocus() assertion cannot fail under Playwright, which emulates
 * focus per page; the native reader lanes observe real document focus. The
 * no-request assertion is a stricter project expectation: it also rejects
 * requests a popup blocker prevents, so such a failure alone is not a
 * conformance verdict.
 */
async function expectNoAdditionalWindow(page, action) {
  const observed = await observePageContext(page, action);
  expect(observed.hasFocus).toBe(true);
  expect(observed.windowRequests).toBe(0);
  // These also cover new pages created through mechanisms other than
  // window.open, such as a navigation target on a consumer element.
  expect(
    observed.opened,
    "Checkbox action must not open another window",
  ).toEqual([]);
  expect(observed.pages).toEqual([page]);
}

describe("default variant", () => {
  const { truth, douglass, washington } = defaultIds;

  test("[CB-K01] Tab and Shift+Tab traverse enabled checkboxes and leave the group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectFocusSequence(page, "Tab", [
      "before-checkbox",
      truth,
      douglass,
      washington,
      "after-checkbox",
    ]);
    await expectFocusSequence(page, "Shift+Tab", [
      washington,
      douglass,
      truth,
      "before-checkbox",
    ]);
  });

  test("[CB-K02] Space checks an unchecked checkbox on key release", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, douglass);
    expect(await isChecked(page, douglass)).toBe(false);
    await page.keyboard.down("Space");
    expect(await isChecked(page, douglass)).toBe(false);
    await page.keyboard.up("Space");
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await page.locator(`#${douglass}`).ariaSnapshot()).toContain(
      "[checked]",
    );
  });

  test("[CB-K03] Space unchecks a checked checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await pressTimes(page, "Tab", 2);
    await expectFocus(page, truth);
    expect(await isChecked(page, truth)).toBe(true);
    await page.keyboard.press("Space");
    expect(await isChecked(page, truth)).toBe(false);
    expect(await page.locator(`#${truth}`).ariaSnapshot()).not.toContain(
      "[checked]",
    );
  });

  test("[CB-K04] Focus and selection retain focus, sibling values and the current page", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    const observed = await observePageContext(page, async () => {
      await pressTimes(page, "Tab", 2);
      expect(await isChecked(page, truth)).toBe(true);
      await page.keyboard.press("Tab");
      expect(await isChecked(page, douglass)).toBe(false);
      await page.keyboard.press("Space");
      await expectFocus(page, douglass);
      expect(await isChecked(page, truth)).toBe(true);
      expect(await isChecked(page, washington)).toBe(false);
    });
    expect(observed.url).toBe(observed.initialURL);
    expect(observed.navigations).toEqual([]);
  });

  describe("browsing context", () => {
    test("[CB-K06] Focus requests no additional window", async ({
      page,
      openCheckbox,
    }) => {
      await observeWindowRequests(page);
      await openCheckbox("default");
      await expectNoAdditionalWindow(page, async () => {
        await pressTimes(page, "Tab", 3);
        await expectFocus(page, douglass);
      });
    });

    test("[CB-K06] Selection requests no additional window", async ({
      page,
      openCheckbox,
    }) => {
      await observeWindowRequests(page);
      await openCheckbox("default");
      await expectNoAdditionalWindow(page, async () => {
        await pressTimes(page, "Tab", 3);
        await expectFocus(page, douglass);
        await page.keyboard.press("Space");
        expect(await isChecked(page, douglass)).toBe(true);
      });
    });

    /**
     * Scenario: a script opens and immediately closes a window when the second
     * checkbox receives focus; Tab to it.
     * Expected: the window observer counts one request.
     */
    test(
      "[CB-K06] A transient window opened on focus fails the window check",
      { tags: ["control"] },
      async ({ page, openCheckbox }) => {
        await observeWindowRequests(page);
        await openCheckbox("default");
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(douglassInput(page), "focus");
        await pressTimes(page, "Tab", 3);
        expect(
          await windowRequests(page),
          "A window opened and immediately closed must still be observed",
        ).toBe(1);
      },
    );

    /**
     * Scenario: a script opens and immediately closes a window when the second
     * checkbox changes; Tab to it and press Space.
     * Expected: the window observer counts one request.
     */
    test(
      "[CB-K06] A transient window opened on change fails the window check",
      { tags: ["control"] },
      async ({ page, openCheckbox }) => {
        await observeWindowRequests(page);
        await openCheckbox("default");
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(douglassInput(page), "change");
        await pressTimes(page, "Tab", 3);
        await page.keyboard.press("Space");
        expect(
          await windowRequests(page),
          "A window opened and immediately closed must still be observed",
        ).toBe(1);
      },
    );

    /**
     * Scenario: a script opens a noopener window when the second checkbox
     * changes; Tab to it and press Space.
     * Expected: window.open returns null, as HTML permits for a noopener window,
     * and the window observer still counts one request.
     * Source: https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-open-dev
     */
    test(
      "[CB-K06] A noopener window whose open call returns null fails the window check",
      { tags: ["control"] },
      async ({ page, openCheckbox }) => {
        await observeWindowRequests(page);
        await openCheckbox("default");
        await douglassInput(page).evaluate((element) => {
          element.addEventListener(
            "change",
            () => {
              window.checkboxPopupReturn = window.open(
                "about:blank",
                "_blank",
                "noopener",
              );
            },
            { once: true },
          );
        });
        await pressTimes(page, "Tab", 3);
        const [popup] = await Promise.all([
          page.context().waitForEvent("page"),
          page.keyboard.press("Space"),
        ]);
        try {
          expect(
            await page.evaluate(() => window.checkboxPopupReturn),
          ).toBeNull();
          expect(await windowRequests(page)).toBe(1);
        } finally {
          await popup.close();
        }
      },
    );
  });
});

describe("tile variant", () => {
  const { truth, douglass, washington } = tileIds;

  test("[CB-K01] Tab and Shift+Tab traverse enabled checkboxes and leave the group", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectFocusSequence(page, "Tab", [
      "before-checkbox",
      truth,
      douglass,
      washington,
      "after-checkbox",
    ]);
    await expectFocusSequence(page, "Shift+Tab", [
      washington,
      douglass,
      truth,
      "before-checkbox",
    ]);
  });

  test("[CB-K02] Space checks an unchecked checkbox on key release", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await pressTimes(page, "Tab", 3);
    await expectFocus(page, douglass);
    expect(await isChecked(page, douglass)).toBe(false);
    await page.keyboard.down("Space");
    expect(await isChecked(page, douglass)).toBe(false);
    await page.keyboard.up("Space");
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await page.locator(`#${douglass}`).ariaSnapshot()).toContain(
      "[checked]",
    );
  });

  test("[CB-K03] Space unchecks a checked checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await pressTimes(page, "Tab", 2);
    await expectFocus(page, truth);
    expect(await isChecked(page, truth)).toBe(true);
    await page.keyboard.press("Space");
    expect(await isChecked(page, truth)).toBe(false);
    expect(await page.locator(`#${truth}`).ariaSnapshot()).not.toContain(
      "[checked]",
    );
  });

  test("[CB-K04] Focus and selection retain focus, sibling values and the current page", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    const observed = await observePageContext(page, async () => {
      await pressTimes(page, "Tab", 2);
      expect(await isChecked(page, truth)).toBe(true);
      await page.keyboard.press("Tab");
      expect(await isChecked(page, douglass)).toBe(false);
      await page.keyboard.press("Space");
      await expectFocus(page, douglass);
      expect(await isChecked(page, truth)).toBe(true);
      expect(await isChecked(page, washington)).toBe(false);
    });
    expect(observed.url).toBe(observed.initialURL);
    expect(observed.navigations).toEqual([]);
  });

  describe("browsing context", () => {
    test("[CB-K06] Focus requests no additional window", async ({
      page,
      openCheckbox,
    }) => {
      await observeWindowRequests(page);
      await openCheckbox("tile");
      await expectNoAdditionalWindow(page, async () => {
        await pressTimes(page, "Tab", 3);
        await expectFocus(page, douglass);
      });
    });

    test("[CB-K06] Selection requests no additional window", async ({
      page,
      openCheckbox,
    }) => {
      await observeWindowRequests(page);
      await openCheckbox("tile");
      await expectNoAdditionalWindow(page, async () => {
        await pressTimes(page, "Tab", 3);
        await expectFocus(page, douglass);
        await page.keyboard.press("Space");
        expect(await isChecked(page, douglass)).toBe(true);
      });
    });
  });
});

/**
 * The aria-disabled tests stay tagged until both keyboard and label activation
 * preserve the checked state in the standard and tile variants.
 */
describe("aria-disabled variant", () => {
  const { douglass } = defaultIds;

  /**
   * Scenario: Tab to the aria-disabled default checkbox and press Space.
   * Expected: the checkbox stays unchecked.
   */
  test(
    "[CB-K05] Space leaves an aria-disabled checkbox unchanged",
    { tags: ["CB-ARIA-DISABLED"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled");
      await pressTimes(page, "Tab", 3);
      await expectFocus(page, douglass);
      expect(await isChecked(page, douglass)).toBe(false);
      await page.keyboard.press("Space");
      expect(await isChecked(page, douglass)).toBe(false);
    },
  );
});

describe("aria-disabled tile variant", () => {
  const { douglass } = tileIds;

  /**
   * Scenario: Tab to the aria-disabled tile checkbox and press Space.
   * Expected: the checkbox stays unchecked.
   */
  test(
    "[CB-K05] Space leaves an aria-disabled checkbox unchanged",
    { tags: ["CB-ARIA-DISABLED"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled-tile");
      await pressTimes(page, "Tab", 3);
      await expectFocus(page, douglass);
      expect(await isChecked(page, douglass)).toBe(false);
      await page.keyboard.press("Space");
      expect(await isChecked(page, douglass)).toBe(false);
    },
  );
});
