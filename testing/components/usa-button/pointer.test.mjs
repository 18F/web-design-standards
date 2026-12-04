import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { clickCenter } from "#support/pointer.mjs";
import {
  clicks,
  expectMouseActivatesOnRelease,
  resetRecords,
  submissions,
} from "#components/usa-button/activation.mjs";
import { buttonNamed } from "#components/usa-button/assertions.mjs";

/**
 * Scenario: measure every enabled button and link button.
 * Expected: each holds an uncovered 24px square, or its box is uncovered and a
 * 24px circle centered on it intersects no other button or link and no other
 * undersized target's circle. Native disabled buttons are not targets.
 */
async function expectTargetsMeetMinimumSize(page) {
  await expectTargetSizeMinimum(
    page.locator(":is(button, a[href]).usa-button"),
    {
      others: page.locator("button, a[href]"),
    },
  );
}

describe("default variant", () => {
  test("[BT-P03] Every enabled button is at least 24px or spaced apart", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectTargetsMeetMinimumSize(page);
  });

  /**
   * Scenario: at 320px, where the default story's buttons wrap and stack,
   * measure every enabled button and link.
   * Expected: each is unobstructed and at least 24px square, or its 24px
   * spacing circle intersects no other target, the unstyled one included.
   */
  test(
    "[BT-P03] Stacked buttons are at least 24px or spaced apart at 320px",
    { tags: ["BT-UNSTYLED-TARGET-SIZE"] },
    async ({ page, openButton }) => {
      await page.setViewportSize(narrowViewport);
      await openButton("default");
      await expectTargetsMeetMinimumSize(page);
    },
  );
});

describe("big variant", () => {
  /**
   * Scenario: measure every enabled button in the big story.
   * Expected: each is unobstructed and at least 24px square, or its 24px
   * spacing circle intersects no other target, the unstyled one included.
   */
  test(
    "[BT-P03] Every enabled button is at least 24px or spaced apart",
    { tags: ["BT-UNSTYLED-TARGET-SIZE"] },
    async ({ page, openButton }) => {
      await openButton("big");
      await expectTargetsMeetMinimumSize(page);
    },
  );
});

describe("unstyled variant", () => {
  test("[BT-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectMouseActivatesOnRelease(page);
  });

  test("[BT-P03] Every enabled button is at least 24px or spaced apart", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("icon variant", () => {
  test("[BT-P03] Every enabled button is at least 24px or spaced apart", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectTargetsMeetMinimumSize(page);
  });
});

describe("links variant", () => {
  test("[BT-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectMouseActivatesOnRelease(page);
  });

  /**
   * Scenario: measure every enabled link button in the links story.
   * Expected: each is unobstructed and at least 24px square, or its 24px
   * spacing circle intersects no other target, the unstyled one included.
   */
  test(
    "[BT-P03] Every enabled button is at least 24px or spaced apart",
    { tags: ["BT-UNSTYLED-TARGET-SIZE"] },
    async ({ page, openButton }) => {
      await openButton("links");
      await expectTargetsMeetMinimumSize(page);
    },
  );
});

describe("consumer form example", () => {
  /**
   * Scenario: click the native disabled submit button.
   * Expected: no click reaches the page and the form is not submitted.
   */
  test("[BT-P01] Clicking the disabled button does not submit the form", async ({
    page,
    openButton,
  }) => {
    await openButton("form");
    const disabled = buttonNamed(page, "Disabled");
    expect(
      await disabled.isDisabled(),
      "The Disabled button must be disabled",
    ).toBe(true);
    await resetRecords(page);
    await clickCenter(page, disabled);
    await nextFrames(page);
    expect(await clicks(page), "Clicks").toEqual([]);
    expect(await submissions(page), "Submissions").toEqual([]);
  });

  test("[BT-P02] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openButton,
  }) => {
    await openButton("form");
    await expectMouseActivatesOnRelease(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: unstyled buttons get a 6px font and no margin.
 * Expected: the target size check rejects buttons that are too small and
 * too close together.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[BT-P03] A row of tiny unstyled buttons packed together fails the target size check", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await page.addStyleTag({
      content:
        ".usa-button--unstyled { font-size: 6px !important; margin: 0 !important; }",
    });
    await expect(expectTargetsMeetMinimumSize(page)).rejects.toThrow(
      /circle meets|covered/,
    );
  });
});
