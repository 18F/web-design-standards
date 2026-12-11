import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import {
  buttonAt,
  expectFocusedControl,
  expectOpenPanels,
  expectTabSequence,
  panelIds,
  panelStates,
  tabToButton,
} from "#components/usa-accordion/assertions.mjs";

/**
 * Scenario: press Enter or Space on a closed button, then again.
 * Expected: the first press opens its panel, the second closes it, and focus
 * stays on the button. `openAfter` lists the panels open after the first
 * press: single-select closes the first panel, multiselectable keeps it.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
 */
async function expectKeyTogglesPanel(page, key, { prefix = "", openAfter }) {
  await expectOpenPanels(page, [0]);
  await tabToButton(page, 1, prefix);
  await page.keyboard.press(key);
  await expectFocusedControl(page, `${prefix}a2`);
  await expectOpenPanels(page, openAfter);
  await page.keyboard.press(key);
  await expectFocusedControl(page, `${prefix}a2`);
  await expectOpenPanels(
    page,
    openAfter.filter((index) => index !== 1),
  );
}

/**
 * Scenario: with the first panel open, press Enter on the third, then the
 * fifth button.
 * Expected: single-select leaves only the last opened panel open;
 * multiselectable leaves every opened panel open.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
 */
async function expectEnterOnEachButton(page, { prefix = "", multiple }) {
  await tabToButton(page, 2, prefix);
  await page.keyboard.press("Enter");
  await expectOpenPanels(page, multiple ? [0, 2] : [2]);
  // The open third panel holds no focusable content.
  await expectTabSequence(page, "Tab", [`${prefix}a4`, `${prefix}a5`]);
  await page.keyboard.press("Enter");
  await expectOpenPanels(page, multiple ? [0, 2, 4] : [4]);
}

/**
 * Scenario: Tab across the accordion from the sentinel before it.
 * Expected: focus visits each button in source order, enters an open panel's
 * content right after its button, skips closed panels and leaves.
 */
async function expectForwardTabOrder(page, ids) {
  await page.locator("#before-accordion").focus();
  await expectTabSequence(page, "Tab", [...ids, "after-accordion"]);
}

/**
 * Scenario: Shift+Tab across the accordion from the sentinel after it.
 * Expected: focus visits each button in reverse source order, enters an open
 * panel's content right before the next button, skips closed panels and
 * leaves.
 */
async function expectReverseTabOrder(page, ids) {
  await page.locator("#after-accordion").focus();
  await expectTabSequence(page, "Shift+Tab", [
    ...[...ids].reverse(),
    "before-accordion",
  ]);
}

/**
 * Scenario: Tab through every button without pressing anything else.
 * Expected: no panel opens or closes, focus lands where Tab sends it, and the
 * URL, document focus and window set stay the same. Call
 * observeWindowRequests before the fixture loads.
 */
async function expectFocusChangesNothing(page, ids) {
  const initial = await panelStates(page);
  await expectNoContextChange(page, async () => {
    await page.locator("#before-accordion").focus();
    for (const id of ids) {
      await page.keyboard.press("Tab");
      await expectFocusedControl(page, id);
      expect(
        await panelStates(page),
        `Panel states with focus on ${id}`,
      ).toEqual(initial);
    }
  });
}

/**
 * Test-only fixture defect: the button toggles its own panel when it gains
 * focus.
 */
async function toggleOnFocus(page, index) {
  await buttonAt(page, index).evaluate((button) =>
    button.addEventListener("focus", () => button.click(), { once: true }),
  );
}

describe("default variant", () => {
  test("[AC-K01] Enter opens a closed panel and closes it again", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectKeyTogglesPanel(page, "Enter", { openAfter: [1] });
  });

  test("[AC-K02] Space opens a closed panel and closes it again", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectKeyTogglesPanel(page, "Space", { openAfter: [1] });
  });

  test("[AC-K03] Opening a panel with the keyboard closes the open panel", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectEnterOnEachButton(page, { multiple: false });
  });

  test("[AC-K05] Tab visits each button in order and skips closed panels", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectForwardTabOrder(page, panelIds());
  });

  test("[AC-K06] Shift+Tab visits each button in reverse order and leaves", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectReverseTabOrder(page, panelIds());
  });

  test("[AC-K07] Focus alone opens, closes and moves nothing", async ({
    page,
    openAccordion,
  }) => {
    await observeWindowRequests(page);
    await openAccordion("default");
    await expectFocusChangesNothing(page, panelIds());
  });

  /**
   * Scenario: the third button clicks itself the first time it gains focus.
   * Expected: the change-on-focus check rejects the panel states once focus
   * reaches the third button.
   */
  test(
    "[AC-K07] A panel that opens on focus fails the change-on-focus check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await observeWindowRequests(page);
      await openAccordion("default");
      await toggleOnFocus(page, 2);
      await expect(expectFocusChangesNothing(page, panelIds())).rejects.toThrow(
        /Panel states with focus on a3/,
      );
    },
  );
});

describe("bordered variant", () => {
  test("[AC-K01] Enter opens a closed panel and closes it again", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectKeyTogglesPanel(page, "Enter", {
      prefix: "b-",
      openAfter: [1],
    });
  });

  test("[AC-K05] Tab visits each button in order and skips closed panels", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectForwardTabOrder(page, panelIds("b-"));
  });
});

describe("multiselectable variant", () => {
  test("[AC-K01] Enter opens a closed panel and closes it again", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectKeyTogglesPanel(page, "Enter", {
      prefix: "m-",
      openAfter: [0, 1],
    });
  });

  test("[AC-K02] Space opens a closed panel and closes it again", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectKeyTogglesPanel(page, "Space", {
      prefix: "m-",
      openAfter: [0, 1],
    });
  });

  test("[AC-K04] Opening a panel with the keyboard keeps the other panels open", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectEnterOnEachButton(page, { prefix: "m-", multiple: true });
  });

  test("[AC-K05] Tab visits each button in order and skips closed panels", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectForwardTabOrder(page, panelIds("m-"));
  });

  test("[AC-K06] Shift+Tab visits each button in reverse order and leaves", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectReverseTabOrder(page, panelIds("m-"));
  });

  test("[AC-K07] Focus alone opens, closes and moves nothing", async ({
    page,
    openAccordion,
  }) => {
    await observeWindowRequests(page);
    await openAccordion("multiselectable");
    await expectFocusChangesNothing(page, panelIds("m-"));
  });
});

describe("consumer panel link example", () => {
  const [first, ...rest] = panelIds();

  test("[AC-K05] Tab enters the open panel right after its button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("linked");
    await expectForwardTabOrder(page, [first, "panel-link", ...rest]);
  });

  test("[AC-K06] Shift+Tab enters the open panel right before the next button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("linked");
    await expectReverseTabOrder(page, [first, "panel-link", ...rest]);
  });

  test("[AC-K05] Tab skips the link once its panel closes", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("linked");
    await tabToButton(page, 0);
    await page.keyboard.press("Enter");
    await expectOpenPanels(page, []);
    await expectTabSequence(page, "Tab", [...rest, "after-accordion"]);
  });
});
