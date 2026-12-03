import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import { expectKeyFollowsEachLink } from "#support/activation.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { clickCenter } from "#support/pointer.mjs";
import { focusedText } from "#support/text.mjs";
import {
  clicks,
  enabledControls,
  enabledLabels,
  expectEnterActivatesEachButton,
  expectSpaceActivatesEachButton,
  followedLink,
  resetRecords,
  submissions,
} from "#components/usa-button/activation.mjs";
import {
  beforeButtons,
  buttonNamed,
  focusableLabels,
  tabToButton,
} from "#components/usa-button/assertions.mjs";

/**
 * Scenario: Tab from the control before the demo to the one after it, then
 * Shift+Tab back.
 * Expected: focus visits every focusable button in document order, skips
 * native disabled buttons, keeps aria-disabled ones and leaves the demo in
 * both directions.
 */
async function expectTabOrder(page, expected) {
  const labels = await focusableLabels(page);
  expect(labels).toEqual(expected);
  await beforeButtons(page).focus();
  for (const label of labels) {
    await page.keyboard.press("Tab");
    expect(await focusedText(page)).toBe(label);
  }
  await page.keyboard.press("Tab");
  await expectFocus(page, "after-button");
  for (const label of [...labels].reverse()) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusedText(page)).toBe(label);
  }
  await page.keyboard.press("Shift+Tab");
  await expectFocus(page, "before-button");
}

/**
 * Scenario: in a form, press Enter and then Space on each enabled submit
 * button.
 * Expected: each press submits the form once, with that button as submitter.
 */
async function expectKeysSubmitWithEachButton(page) {
  const labels = await enabledLabels(page);
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    for (const key of ["Enter", " "]) {
      await tabToButton(page, label);
      await resetRecords(page);
      await page.keyboard.press(key);
      await nextFrames(page);
      expect(
        await submissions(page),
        `Submissions after ${key} on ${label}`,
      ).toEqual([label]);
    }
  }
}

/**
 * Scenario: press Enter, press Space and click the aria-disabled control.
 * Expected: it is exposed as disabled, so none of these submit the form or
 * follow the link.
 */
async function expectAriaDisabledInert(page) {
  const button = buttonNamed(page, "aria-disabled");
  expect(await button.getAttribute("aria-disabled")).toBe("true");
  for (const key of ["Enter", " "]) {
    await tabToButton(page, "aria-disabled");
    await resetRecords(page);
    await page.keyboard.press(key);
    expect(await followedLink(page), `${key} must not follow the link`).toBe(
      false,
    );
    expect(await submissions(page), `Submissions after ${key}`).toEqual([]);
  }
  await resetRecords(page);
  await clickCenter(page, button);
  expect(await followedLink(page), "A click must not follow the link").toBe(
    false,
  );
  expect(await submissions(page), "Submissions after a click").toEqual([]);
}

/**
 * Scenario: Tab onto each focusable control.
 * Expected: receiving focus clicks, submits and navigates nothing, and opens
 * no window. Call observeWindowRequests before the fixture loads.
 */
async function expectFocusChangesNothing(page) {
  const labels = await focusableLabels(page);
  await beforeButtons(page).focus();
  await resetRecords(page);
  await expectNoContextChange(page, async () => {
    for (const label of labels) {
      await page.keyboard.press("Tab");
      await nextFrames(page);
      expect(await focusedText(page)).toBe(label);
      expect(await clicks(page), `Clicks after focus on ${label}`).toEqual([]);
      expect(await submissions(page)).toEqual([]);
    }
  });
}

describe("default variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("secondary variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("accent-cool variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("accent-warm variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("base variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("outline variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("outline-inverse variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("big variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectTabOrder(page, ["Default", "aria-disabled", "Unstyled button"]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("unstyled variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("icon variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K02] Enter activates each enabled button once", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectEnterActivatesEachButton(page);
  });

  test("[BT-K03] Space activates each enabled button once on release", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectSpaceActivatesEachButton(page);
  });
});

describe("links variant", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K04] Enter follows each enabled link button", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectKeyFollowsEachLink(page, "Enter", enabledControls);
  });

  test("[BT-K05] Space follows each enabled link button", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectKeyFollowsEachLink(page, " ", enabledControls);
  });

  /**
   * Scenario: in the links story, press Enter, press Space and click the
   * aria-disabled link button.
   * Expected: none of these follow the link or submit anything.
   */
  test(
    "[BT-K07] The aria-disabled control does not submit or navigate",
    { tags: ["BT-ARIA-DISABLED"] },
    async ({ page, openButton }) => {
      await openButton("links");
      await expectAriaDisabledInert(page);
    },
  );

  test("[BT-K08] Focusing a control does not click, submit or navigate", async ({
    page,
    openButton,
  }) => {
    await observeWindowRequests(page);
    await openButton("links");
    await expectFocusChangesNothing(page);
  });
});

describe("consumer form example", () => {
  test("[BT-K01] Tab and Shift+Tab visit focusable buttons in order and leave the demo", async ({
    page,
    openButton,
  }) => {
    await openButton("form");
    await expectTabOrder(page, [
      "Default",
      "Hover",
      "Active",
      "Focus",
      "aria-disabled",
      "Unstyled button",
    ]);
  });

  test("[BT-K06] Enter and Space submit the form once with the pressed button", async ({
    page,
    openButton,
  }) => {
    await openButton("form");
    await expectKeysSubmitWithEachButton(page);
  });

  /**
   * Scenario: in the form example, press Enter, press Space and click the
   * aria-disabled button.
   * Expected: none of these submit the form or follow a link.
   */
  test(
    "[BT-K07] The aria-disabled control does not submit or navigate",
    { tags: ["BT-ARIA-DISABLED"] },
    async ({ page, openButton }) => {
      await openButton("form");
      await expectAriaDisabledInert(page);
    },
  );

  test("[BT-K08] Focusing a control does not click, submit or navigate", async ({
    page,
    openButton,
  }) => {
    await observeWindowRequests(page);
    await openButton("form");
    await expectFocusChangesNothing(page);
  });
});
