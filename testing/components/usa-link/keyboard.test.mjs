import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import {
  focusedLinkIndex,
  layouts,
  linkClicks,
  links,
  routeExternalLinks,
  walkLinks,
} from "#components/usa-link/links.mjs";

/**
 * Scenario: Tab from the sentinel before the example through every link,
 * then once more.
 * Expected: each press reaches the next link in document order, and the last
 * press leaves for the sentinel after the example.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the example through every
 * link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the example.
 */
async function expectReverseTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { key: "Shift+Tab", leave: true });
}

/**
 * Scenario: with the external site answered offline, Tab to each link in
 * turn and press Enter.
 * Expected: each Enter activates the focused link once, and focus stays on
 * it.
 */
async function expectEnterActivates(page, variant) {
  const external = await routeExternalLinks(page);
  const opened = [];
  await walkLinks(page, variant, async (index) => {
    const link = layouts[variant][index];
    await page.keyboard.press("Enter");
    // Firefox drops a key pressed while a new tab is still opening.
    if (link.external === "new-tab") {
      opened.push(link.href);
      await expect
        .poll(external.opened, {
          message: `Tabs opened after Enter on link ${index + 1}`,
        })
        .toEqual(opened);
    }
    expect(
      await linkClicks(page),
      `Enter must activate link ${index + 1} once`,
    ).toEqual(Array.from({ length: index + 1 }, (_, position) => position));
    expect(
      await focusedLinkIndex(page),
      `Focus must stay on link ${index + 1}`,
    ).toBe(index);
  });
}

/**
 * Scenario: with the external site answered offline, Tab to each link in
 * turn and press Enter, recording the requests the page makes, its
 * window.open calls and the tabs that open. Call observeWindowRequests
 * before the fixture loads.
 * Expected: the link whose hidden label says it opens in a new tab opens one
 * tab at its href, every other external link requests its href in the same
 * tab, a link to `javascript:void(0);` does neither, and no link calls
 * window.open, so each link does what its name announces.
 */
async function expectNewTabOnlyWhereNamed(page, variant) {
  const external = await routeExternalLinks(page);
  const requested = [];
  const opened = [];
  await walkLinks(page, variant, async (index) => {
    const link = layouts[variant][index];
    await page.keyboard.press("Enter");
    if (link.external === "new-tab") opened.push(link.href);
    else if (link.external) requested.push(link.href);
    const message = `Tabs opened after Enter on link ${index + 1}`;
    // Waits first for what the link should do, then checks the rest. A
    // window.open call in a click handler is counted before the link's own
    // request, but its tab can be listed later.
    if (link.external === "new-tab") await external.expectTabs(opened, message);
    await expect
      .poll(external.requested, {
        message: `Same-tab requests after Enter on link ${index + 1}`,
      })
      .toEqual(requested);
    expect(
      await windowRequests(page),
      `Window requests after Enter on link ${index + 1}`,
    ).toBe(0);
    if (link.external !== "new-tab") await external.expectTabs(opened, message);
  });
}

/**
 * Scenario: Tab through every link, observing the page context.
 * Expected: focus alone opens no window and changes neither the URL nor the
 * document.
 */
async function expectFocusKeepsContext(page, variant) {
  await expectNoContextChange(page, () => walkLinks(page, variant));
}

describe("default variant", () => {
  test("[LK-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectTabOrder(page, "default");
  });

  test("[LK-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[LK-K03] Enter activates each focused link once", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectEnterActivates(page, "default");
  });

  test("[LK-K04] Enter opens a new tab only from the link whose name says it does", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("default");
    await expectNewTabOnlyWhereNamed(page, "default");
  });

  test("[LK-K05] Focusing each link leaves the page context unchanged", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectTabOrder(page, "long-labels");
  });

  test("[LK-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectReverseTabOrder(page, "long-labels");
  });

  test("[LK-K03] Enter activates each focused link once", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectEnterActivates(page, "long-labels");
  });

  test("[LK-K04] Enter opens a new tab only from the link whose name says it does", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    await expectNewTabOnlyWhereNamed(page, "long-labels");
  });

  test("[LK-K05] Focusing each link leaves the page context unchanged", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    await expectFocusKeepsContext(page, "long-labels");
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
   * Scenario: take the same-tab external link out of the Tab order, then
   * run the Tab order check.
   * Expected: the check rejects the third press, which skips that link.
   */
  test("[LK-K01] A link out of the Tab order fails the Tab order check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "default")).rejects.toThrow(
      'Tab 3 must reach link 3, "external website"',
    );
  });

  /**
   * Scenario: make the link on the dark background swallow Shift+Tab, then
   * run the reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[LK-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .nth(4)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "default")).rejects.toThrow(
      'Shift+Tab 3 must reach link 4, "external website"',
    );
  });

  /**
   * Scenario: make the first long link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[LK-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page
      .locator(links)
      .first()
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "long-labels")).rejects.toThrow(
      "Enter must activate link 1 once",
    );
  });

  /**
   * Scenario: remove target="_blank" from the link named as opening a new
   * tab, then run the new tab check.
   * Expected: the check rejects that link, which now opens in the same tab.
   */
  test("[LK-K04] A new-tab link that opens in the same tab fails the new tab check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) => link.removeAttribute("target"));
    await expect(expectNewTabOnlyWhereNamed(page, "default")).rejects.toThrow(
      "Tabs opened after Enter on link 4",
    );
  });

  /**
   * Scenario: a script also opens the same-tab external link's href in a
   * new tab when it is activated, then run the new tab check.
   * Expected: the check rejects that link's window request, for a tab its
   * name does not announce.
   */
  test("[LK-K04] A same-tab external link that opens a new tab fails the new tab check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) =>
        link.addEventListener("click", () => window.open(link.href, "_blank")),
      );
    await expect(
      expectNewTabOnlyWhereNamed(page, "long-labels"),
    ).rejects.toThrow("Window requests after Enter on link 2");
  });

  /**
   * Scenario: point the first long link, which goes nowhere, at the external
   * site with target="_blank", then run the new tab check.
   * Expected: the check rejects the tab that link opens, which its name does
   * not announce, at that link, even though the tab can be listed after
   * Enter returns.
   */
  test("[LK-K04] A link that silently opens a new tab fails the new tab check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    await page
      .locator(links)
      .first()
      .evaluate((link, href) => {
        link.href = href;
        link.target = "_blank";
      }, layouts["long-labels"][1].href);
    await expect(
      expectNewTabOnlyWhereNamed(page, "long-labels"),
    ).rejects.toThrow("Tabs opened after Enter on link 1");
  });

  /**
   * Scenario: before the walk, a form with target="_blank" opens a tab at
   * the external site, which the page's record of link clicks never sees,
   * then run the new tab check. The tab is listed once it opens, whether or
   * not its page loads.
   * Expected: the barrier tab's count finds the extra tab at the first link.
   */
  test("[LK-K04] A tab opened by a form fails the new tab check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    const popup = page.waitForEvent("popup");
    await page.evaluate((href) => {
      const form = document.createElement("form");
      form.action = href;
      form.target = "_blank";
      document.body.append(form);
      form.submit();
    }, layouts["long-labels"][1].href);
    await popup;
    await expect(
      expectNewTabOnlyWhereNamed(page, "long-labels"),
    ).rejects.toThrow("Tabs opened after Enter on link 1");
  });

  /**
   * Scenario: a script also clicks a hidden link to the external site with
   * target="_blank" when the last long link is activated, then run the new
   * tab check.
   * Expected: the check rejects the tab the page asks for, which that link's
   * name does not announce, at that link, though no key follows it.
   */
  test("[LK-K04] A last link that also opens a new tab fails the new tab check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("long-labels");
    await page
      .locator(links)
      .last()
      .evaluate((link) =>
        link.addEventListener("click", () => {
          const hidden = document.createElement("a");
          hidden.href = link.href;
          hidden.target = "_blank";
          document.body.append(hidden);
          hidden.click();
          hidden.remove();
        }),
      );
    await expect(
      expectNewTabOnlyWhereNamed(page, "long-labels"),
    ).rejects.toThrow("Tabs opened after Enter on link 4");
  });

  /**
   * Scenario: a script opens and immediately closes a window when the link
   * on the dark background receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[LK-K05] A transient window opened on focus fails the context check", async ({
    page,
    openLink,
  }) => {
    await observeWindowRequests(page);
    await openLink("default");
    await openTransientWindowOn(page.locator(links).nth(4), "focus");
    await expect(expectFocusKeepsContext(page, "default")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
