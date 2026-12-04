import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { expectMouseActivatesEachOnRelease } from "#support/activation.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { clickCenter } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  clicks,
  enabledControls,
  resetRecords,
} from "#components/usa-button/activation.mjs";
import { nameOf } from "#components/usa-button-group/assertions.mjs";

/** Every enabled control in the groups, named by its group. */
const groupControls = { ...enabledControls, nameOf };

/**
 * Scenario: click the center of each disabled or aria-disabled button.
 * Expected: no click reaches the page from any of them.
 */
async function expectClicksOnUnavailableIgnored(page) {
  const buttons = await page
    .locator('.usa-button:disabled, .usa-button[aria-disabled="true"]')
    .all();
  expect(buttons.length, "Unavailable buttons").toBeGreaterThan(0);
  for (const button of buttons) {
    const name = await nameOf(button);
    await resetRecords(page);
    await clickCenter(page, button);
    await nextFrames(page);
    expect(await clicks(page), `Clicks after a click on ${name}`).toEqual([]);
  }
}

/**
 * Scenario: measure every enabled button and link, segments included, where
 * each later segment paints over the 2px stroke it shares with the one
 * before.
 * Expected: each holds an uncovered 24px square, or its box is uncovered and a
 * 24px circle centered on it meets no other control and no other undersized
 * target's circle. Native disabled buttons are not targets.
 */
async function expectTargetsMeetMinimumSize(page) {
  await expectTargetSizeMinimum(page.locator(".usa-button"), {
    others: page.locator("button, a[href]"),
  });
}

describe("default variant", () => {
  test("[BG-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectMouseActivatesEachOnRelease(page, groupControls);
  });

  test("[BG-P03] Every enabled control is at least 24px or spaced apart", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectTargetsMeetMinimumSize(page);
  });

  test("[BG-P03] Stacked controls are at least 24px or spaced apart at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("default");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("segmented variant", () => {
  test("[BG-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectMouseActivatesEachOnRelease(page, groupControls);
  });

  test("[BG-P03] Every enabled control is at least 24px or spaced apart", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectTargetsMeetMinimumSize(page);
  });

  test("[BG-P03] Segments are at least 24px or spaced apart at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("segmented");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectMouseActivatesEachOnRelease(page, groupControls);
  });

  test("[BG-P03] Every enabled control is at least 24px or spaced apart", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectTargetsMeetMinimumSize(page);
  });

  test("[BG-P03] Stacked controls are at least 24px or spaced apart at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("text-wrapping");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("nested variant", () => {
  test("[BG-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectMouseActivatesEachOnRelease(page, groupControls);
  });

  test("[BG-P03] Every enabled control is at least 24px or spaced apart", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectTargetsMeetMinimumSize(page);
  });

  test("[BG-P03] Stacked controls are at least 24px or spaced apart at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("nested");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("disabled configuration", () => {
  test("[BG-P01] Clicking an unavailable button sends no click to the page", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("disabled");
    await expectClicksOnUnavailableIgnored(page);
  });
});

describe("aria-disabled configuration", () => {
  /**
   * Scenario: click the center of the aria-disabled Continue button.
   * Expected: no click reaches the page.
   */
  test(
    "[BG-P01] Clicking an unavailable button sends no click to the page",
    { tags: ["BG-ARIA-DISABLED"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("aria-disabled");
      await expectClicksOnUnavailableIgnored(page);
    },
  );

  test("[BG-P03] Every enabled control is at least 24px or spaced apart", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("segmented-disabled configuration", () => {
  test("[BG-P01] Clicking an unavailable button sends no click to the page", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-disabled");
    await expectClicksOnUnavailableIgnored(page);
  });
});

describe("segmented-aria-disabled configuration", () => {
  /**
   * Scenario: click the center of each aria-disabled segment.
   * Expected: no click reaches the page.
   */
  test(
    "[BG-P01] Clicking an unavailable button sends no click to the page",
    { tags: ["BG-ARIA-DISABLED"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("segmented-aria-disabled");
      await expectClicksOnUnavailableIgnored(page);
    },
  );
});

/** Stop clicks on aria-disabled buttons before the page sees them. */
const blockClicksOnAriaDisabled = (page) =>
  page.evaluate(() =>
    window.addEventListener(
      "click",
      (event) => {
        if (!event.target.closest?.('.usa-button[aria-disabled="true"]'))
          return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true,
    ),
  );

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: in the disabled configuration, swap the Continue button's
   * disabled attribute for aria-disabled="true", which does not stop clicks.
   * Expected: the unavailable click check rejects the click on Continue.
   */
  test("[BG-P01] An unavailable button that still clicks fails the unavailable click check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("disabled");
    await page.locator(".usa-button:disabled").evaluate((button) => {
      button.disabled = false;
      button.setAttribute("aria-disabled", "true");
    });
    await expect(expectClicksOnUnavailableIgnored(page)).rejects.toThrow(
      /Clicks after a click on Continue in group 1/,
    );
  });

  /**
   * Scenario: make the Continue button click itself as soon as the mouse
   * goes down on it.
   * Expected: the release check rejects the click on press.
   */
  test("[BG-P02] A button that activates on mouse down fails the release check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page
      .getByRole("button", { name: "Continue" })
      .evaluate((button) =>
        button.addEventListener("mousedown", () => button.click()),
      );
    await expect(
      expectMouseActivatesEachOnRelease(page, groupControls),
    ).rejects.toThrow(/Clicks after pressing Continue in group 1/);
  });

  /**
   * Scenario: give every segment a 6px font and no padding, so the segments
   * shrink below 24px and still touch.
   * Expected: the target size check rejects Map, too small and with a 24px
   * circle that meets Hybrid beside it.
   */
  test("[BG-P03] A tiny segment packed against its neighbors fails the target size check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page.addStyleTag({
      content:
        ".usa-button { font-size: 6px !important; padding: 0 !important; }",
    });
    await expect(expectTargetsMeetMinimumSize(page)).rejects.toThrow(
      /"Map".*circle meets .*"Hybrid"/,
    );
  });
});

describe("positive controls", () => {
  /**
   * Scenario: stop clicks on the aria-disabled Continue button before the
   * page sees them, as an author's handler would.
   * Expected: the unavailable click check accepts it, so its rejection of the
   * shipped button is not a measuring fault.
   */
  test(
    "[BG-P01] An aria-disabled button that blocks clicks passes the unavailable click check",
    { tags: ["control"] },
    async ({ page, openButtonGroup }) => {
      await openButtonGroup("aria-disabled");
      await blockClicksOnAriaDisabled(page);
      await expectClicksOnUnavailableIgnored(page);
    },
  );
});
