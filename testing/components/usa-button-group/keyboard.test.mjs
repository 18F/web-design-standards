import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import {
  expectEnterActivatesEach,
  expectKeyFollowsEachLink,
  expectSpaceActivatesEach,
} from "#support/activation.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  clicks,
  records,
  resetRecords,
} from "#components/usa-button/activation.mjs";
import { enabledSelector } from "#components/usa-button/assertions.mjs";
import {
  beforeGroups,
  expectTabOrder,
  focusableSelector,
  focusedName,
  nameOf,
  namesOf,
  tabToButton,
} from "#components/usa-button-group/assertions.mjs";

/** The group's buttons and links, named and reached as its other checks do. */
const groupButtonsOnly = {
  selector: `button${enabledSelector}`,
  nameOf,
  tab: tabToButton,
  records,
  noun: "buttons",
};
const groupLinksOnly = {
  selector: `a${enabledSelector}`,
  nameOf,
  tab: tabToButton,
  records,
};

/**
 * Scenario: Tab onto each aria-disabled button and press Enter, then Space.
 * Expected: it is exposed as disabled, so neither key sends a click to the
 * page. The pointer checks cover clicks.
 */
async function expectAriaDisabledIgnoresKeys(page) {
  const buttons = await page.locator('.usa-button[aria-disabled="true"]').all();
  expect(buttons.length, "aria-disabled buttons").toBeGreaterThan(0);
  for (const button of buttons) {
    const name = await nameOf(button);
    for (const [key, label] of [
      ["Enter", "Enter"],
      [" ", "Space"],
    ]) {
      await tabToButton(page, button);
      await resetRecords(page);
      await page.keyboard.press(key);
      await nextFrames(page);
      expect(await clicks(page), `Clicks after ${label} on ${name}`).toEqual(
        [],
      );
    }
  }
}

/** Each button's classes and pressed and current states, in order. */
const looks = (page) =>
  page
    .locator(".usa-button")
    .evaluateAll((elements) =>
      elements.map((element) =>
        [
          element.className,
          element.getAttribute("aria-pressed"),
          element.getAttribute("aria-current"),
        ].join("|"),
      ),
    );

/**
 * Scenario: Tab onto each focusable control in turn.
 * Expected: receiving focus clicks and navigates nothing, opens no window and
 * changes no button's classes, pressed state or current state, so focus
 * never changes which segment looks selected. Call observeWindowRequests
 * before the fixture loads.
 */
async function expectFocusChangesNothing(page) {
  const names = await namesOf(page.locator(focusableSelector));
  expect(names.length, "Focusable controls").toBeGreaterThan(0);
  const before = await looks(page);
  await beforeGroups(page).focus();
  await resetRecords(page);
  await expectNoContextChange(page, async () => {
    for (const [index, name] of names.entries()) {
      await page.keyboard.press("Tab");
      await nextFrames(page);
      expect(await focusedName(page), `Focus after Tab ${index + 1}`).toBe(
        name,
      );
      expect(await clicks(page), `Clicks after focus on ${name}`).toEqual([]);
      expect(await looks(page), `Buttons after focus on ${name}`).toEqual(
        before,
      );
    }
  });
}

describe("default variant", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectTabOrder(page, 2);
  });

  test("[BG-K02] Enter activates each enabled button once", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectEnterActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K03] Space activates each enabled button once on release", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectSpaceActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K04] Enter follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectKeyFollowsEachLink(page, "Enter", groupLinksOnly);
  });

  test("[BG-K05] Space follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectKeyFollowsEachLink(page, " ", groupLinksOnly);
  });

  test("[BG-K07] Focusing a control does not click, navigate or change the buttons", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("default");
    await expectFocusChangesNothing(page);
  });
});

describe("segmented variant", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectTabOrder(page, 27);
  });

  test("[BG-K02] Enter activates each enabled button once", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectEnterActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K03] Space activates each enabled button once on release", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectSpaceActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K07] Focusing a control does not click, navigate or change the buttons", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("segmented");
    await expectFocusChangesNothing(page);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectTabOrder(page, 5);
  });

  test("[BG-K02] Enter activates each enabled button once", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectEnterActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K03] Space activates each enabled button once on release", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectSpaceActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K04] Enter follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectKeyFollowsEachLink(page, "Enter", groupLinksOnly);
  });

  test("[BG-K05] Space follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectKeyFollowsEachLink(page, " ", groupLinksOnly);
  });

  test("[BG-K07] Focusing a control does not click, navigate or change the buttons", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("text-wrapping");
    await expectFocusChangesNothing(page);
  });
});

describe("nested variant", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectTabOrder(page, 8);
  });

  test("[BG-K02] Enter activates each enabled button once", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectEnterActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K03] Space activates each enabled button once on release", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectSpaceActivatesEach(page, groupButtonsOnly);
  });

  test("[BG-K04] Enter follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectKeyFollowsEachLink(page, "Enter", groupLinksOnly);
  });

  test("[BG-K05] Space follows each enabled link", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectKeyFollowsEachLink(page, " ", groupLinksOnly);
  });

  test("[BG-K07] Focusing a control does not click, navigate or change the buttons", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("nested");
    await expectFocusChangesNothing(page);
  });
});

describe("disabled configuration", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("disabled");
    await expectTabOrder(page, 1);
  });
});

describe("aria-disabled configuration", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectTabOrder(page, 2);
  });

  /**
   * Scenario: Tab onto the aria-disabled Continue button and press Enter,
   * then Space.
   * Expected: no click reaches the page.
   */
  test(
    "[BG-K06] Aria-disabled buttons ignore Enter and Space",
    { tags: ["BG-ARIA-DISABLED"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("aria-disabled");
      await expectAriaDisabledIgnoresKeys(page);
    },
  );

  test("[BG-K07] Focusing a control does not click, navigate or change the buttons", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("aria-disabled");
    await expectFocusChangesNothing(page);
  });
});

describe("segmented-disabled configuration", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-disabled");
    await expectTabOrder(page, 0);
  });
});

describe("segmented-aria-disabled configuration", () => {
  test("[BG-K01] Tab and Shift+Tab visit focusable buttons in order and leave the groups", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-aria-disabled");
    await expectTabOrder(page, 27);
  });

  /**
   * Scenario: Tab onto each aria-disabled segment and press Enter, then
   * Space.
   * Expected: no click reaches the page.
   */
  test(
    "[BG-K06] Aria-disabled buttons ignore Enter and Space",
    { tags: ["BG-ARIA-DISABLED"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("segmented-aria-disabled");
      await expectAriaDisabledIgnoresKeys(page);
    },
  );
});

/**
 * Cancel Enter, and Space unless `enterOnly`, on aria-disabled buttons before
 * they activate, as an author's handler would.
 */
const blockKeysOnAriaDisabled = (page, { enterOnly = false } = {}) =>
  page.evaluate((onlyEnter) => {
    const keys = onlyEnter ? ["Enter"] : ["Enter", " "];
    const cancel = (event) => {
      if (
        event.target.closest?.('.usa-button[aria-disabled="true"]') &&
        keys.includes(event.key)
      )
        event.preventDefault();
    };
    window.addEventListener("keydown", cancel, true);
    window.addEventListener("keyup", cancel, true);
  }, enterOnly);

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: give the Back link tabindex="-1", taking it out of the Tab
   * order.
   * Expected: the Tab order check rejects the first Tab, which skips Back.
   */
  test("[BG-K01] A control removed from the Tab order fails the Tab order check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .getByRole("link", { name: "Back" })
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, 2)).rejects.toThrow(/Tab 1/);
  });

  /**
   * Scenario: cancel Enter on the Continue button before it activates.
   * Expected: the Enter check rejects the Continue button.
   */
  test("[BG-K02] A button that ignores Enter fails the Enter check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.getByRole("button", { name: "Continue" }).evaluate((button) =>
      button.addEventListener("keydown", (event) => {
        if (event.key === "Enter") event.preventDefault();
      }),
    );
    await expect(
      expectEnterActivatesEach(page, groupButtonsOnly),
    ).rejects.toThrow(/Clicks after Enter on Continue in group 1/);
  });

  /**
   * Scenario: make the Continue button click itself as soon as Space goes
   * down.
   * Expected: the Space check rejects the click while Space is held.
   */
  test("[BG-K03] A button that activates on Space press fails the Space check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.getByRole("button", { name: "Continue" }).evaluate((button) =>
      button.addEventListener("keydown", (event) => {
        if (event.key === " ") button.click();
      }),
    );
    await expect(
      expectSpaceActivatesEach(page, groupButtonsOnly),
    ).rejects.toThrow(/Clicks while Space is held on Continue in group 1/);
  });

  /**
   * Scenario: cancel every click on the Back link, so it is never followed.
   * Expected: the Enter link check rejects the Back link.
   */
  test("[BG-K04] A link that is not followed fails the Enter link check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .getByRole("link", { name: "Back" })
      .evaluate((link) =>
        link.addEventListener("click", (event) => event.preventDefault()),
      );
    await expect(
      expectKeyFollowsEachLink(page, "Enter", groupLinksOnly),
    ).rejects.toThrow(/Enter on Back in group 1 must follow the link/);
  });

  /**
   * Scenario: stop Space keydown events before the USWDS button script sees
   * them, so Space no longer clicks the Back link.
   * Expected: the Space link check rejects the Back link.
   */
  test("[BG-K05] A link that Space does not click fails the Space link check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.evaluate(() =>
      window.addEventListener(
        "keydown",
        (event) => {
          if (event.key === " ") event.stopImmediatePropagation();
        },
        true,
      ),
    );
    await expect(
      expectKeyFollowsEachLink(page, " ", groupLinksOnly),
    ).rejects.toThrow(/Space on Back in group 1 must follow the link/);
  });

  /**
   * Scenario: cancel Enter on the aria-disabled Continue button but let
   * Space through.
   * Expected: the aria-disabled key check rejects Space on Continue.
   */
  test("[BG-K06] A blocker that lets Space through fails the aria-disabled key check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await blockKeysOnAriaDisabled(page, { enterOnly: true });
    await expect(expectAriaDisabledIgnoresKeys(page)).rejects.toThrow(
      /Clicks after Space on Continue in group 1/,
    );
  });

  /**
   * Scenario: make the Hybrid segment in the first group take the filled
   * look when it receives focus.
   * Expected: the focus check rejects the change to the buttons.
   */
  test("[BG-K07] A segment that changes its look on focus fails the focus check", async ({
    page,
    openButtonGroup,
  }) => {
    await observeWindowRequests(page);
    await openButtonGroup("segmented");
    await page
      .locator(".usa-button-group--segmented .usa-button")
      .nth(1)
      .evaluate((button) =>
        button.addEventListener("focus", () =>
          button.classList.remove("usa-button--outline"),
        ),
      );
    await expect(expectFocusChangesNothing(page)).rejects.toThrow(
      /Buttons after focus on Hybrid in group 1/,
    );
  });
});

describe("positive controls", () => {
  /**
   * Scenario: cancel Enter and Space on the aria-disabled Continue button
   * before it activates, as an author's handler would.
   * Expected: the aria-disabled key check accepts it, so its rejection of the
   * shipped button is not a measuring fault.
   */
  test(
    "[BG-K06] An aria-disabled button that cancels Enter and Space passes the aria-disabled key check",
    { tags: ["control"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("aria-disabled");
      await blockKeysOnAriaDisabled(page);
      await expectAriaDisabledIgnoresKeys(page);
    },
  );
});
