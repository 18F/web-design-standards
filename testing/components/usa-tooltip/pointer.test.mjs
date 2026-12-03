import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { nextFrames, pauseClock } from "#support/isolation.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  clicks,
  expectHoverable,
  expectShown,
  hoverTrigger,
  hoverableIndexes,
  labelOf,
  lingerTime,
  moveOntoTooltip,
  pointAway,
  resetClicks,
  shipped,
  showDelay,
  tooltipStates,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/** Every trigger in the story that pointing at shows passes the hoverable check. */
async function expectEachHoverable(page, variant) {
  for (const index of hoverableIndexes(variant))
    await expectHoverable(page, index);
}

/**
 * Scenario: on a paused clock, point at each trigger and let the page rest a
 * minute, then move onto the tooltip and rest another minute.
 * Expected: the tooltip stays shown through both rests and hides only once
 * the pointer leaves the trigger and tooltip.
 */
async function expectHoverPersists(page, variant) {
  for (const index of hoverableIndexes(variant)) {
    const label = await labelOf(triggerAt(page, index));
    await pointAway(page);
    await hoverTrigger(page, index);
    await page.clock.runFor(showDelay);
    await expectShown(page, [index], `with the pointer on ${label}`);
    await page.clock.runFor(lingerTime);
    await expectShown(page, [index], `a minute after pointing at ${label}`);
    await moveOntoTooltip(page, index);
    await page.clock.runFor(lingerTime);
    await expectShown(
      page,
      [index],
      `a minute after moving onto the ${label} tooltip`,
    );
  }
  await pointAway(page);
}

/**
 * Scenario: point at each trigger and press Escape; point again, move onto
 * the tooltip and press Escape.
 * Expected: each press hides the tooltip while the pointer stays where it
 * is, so dismissal needs no pointer move.
 * Source: https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus
 */
async function expectEscapeHidesUnderPointer(page, variant) {
  for (const index of hoverableIndexes(variant)) {
    const label = await labelOf(triggerAt(page, index));
    await pointAway(page);
    await hoverTrigger(page, index);
    await expectShown(page, [index], `with the pointer on ${label}`);
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape with the pointer on ${label}`);
    await pointAway(page);
    await hoverTrigger(page, index);
    await expectShown(page, [index], `with the pointer back on ${label}`);
    await moveOntoTooltip(page, index);
    await page.keyboard.press("Escape");
    // Hiding a side tooltip can uncover the neighboring trigger under the
    // pointer, and the browser then fires mouseover on it, so only this
    // tooltip must hide.
    await expect
      .poll(async () => (await tooltipStates(page))[index].shown, {
        message: `The ${label} tooltip must hide after Escape with the pointer on it`,
      })
      .toBe(false);
  }
}

/**
 * Scenario: measure every trigger, and in the footer every link, against
 * each link, button and trigger around it.
 * Expected: each holds an uncovered 24px square, or its box is uncovered and
 * a 24px circle centered on it meets no other target and no other undersized
 * target's circle.
 */
async function expectTargetsMeetMinimumSize(page, targets) {
  await expectTargetSizeMinimum(page.locator(targets), {
    others: page.locator("button, a[href], .usa-tooltip__trigger"),
  });
}

/**
 * Scenario: press the mouse on each trigger, move off and release; then
 * press and release on it.
 * Expected: nothing is clicked on the press or the cancelled release; a
 * release on the trigger clicks it once.
 */
async function expectMouseActivatesOnRelease(page, variant) {
  for (const index of shipped[variant].keys()) {
    const trigger = triggerAt(page, index);
    const label = await labelOf(trigger);
    const pending = async () =>
      expect(await clicks(page), `Clicks on press of ${label}`).toEqual([]);
    await trigger.scrollIntoViewIfNeeded();
    await resetClicks(page);
    await pressAndRelease(page, trigger, true, pending);
    await nextFrames(page);
    expect(
      await clicks(page),
      `Clicks after releasing ${label} off the trigger`,
    ).toEqual([]);
    await pressAndRelease(page, trigger, false, pending);
    await nextFrames(page);
    expect(
      await clicks(page),
      `Clicks after releasing ${label} on the trigger`,
    ).toEqual([label]);
  }
}

/** Triggers that show text; the icon trigger shows none, so innerText is empty. */
const textTriggers = (page) => page.locator(".usa-tooltip__trigger:not(svg)");

describe("default variant", () => {
  test("[TT-P01] The pointer moves onto each tooltip without hiding it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectEachHoverable(page, "default");
  });

  test("[TT-P02] Each tooltip stays shown while the pointer rests on it", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("default");
    await expectHoverPersists(page, "default");
  });

  test("[TT-P03] Escape hides each tooltip without moving the pointer", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectEscapeHidesUnderPointer(page, "default");
  });

  test("[TT-P04] Every trigger is at least 24px or spaced apart", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTargetsMeetMinimumSize(page, ".usa-tooltip__trigger");
  });

  test("[TT-P05] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectMouseActivatesOnRelease(page, "default");
  });

  test("[TT-P06] Visible labels are part of the trigger names", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectLabelsInNames(page, {
      fields: [],
      buttons: textTriggers(page),
    });
  });
});

describe("utility variant", () => {
  test("[TT-P01] The pointer moves onto each tooltip without hiding it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectEachHoverable(page, "utility");
  });

  test("[TT-P02] Each tooltip stays shown while the pointer rests on it", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("utility");
    await expectHoverPersists(page, "utility");
  });

  test("[TT-P03] Escape hides each tooltip without moving the pointer", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectEscapeHidesUnderPointer(page, "utility");
  });

  test("[TT-P04] Every trigger is at least 24px or spaced apart", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTargetsMeetMinimumSize(page, ".usa-tooltip__trigger");
  });

  test("[TT-P05] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectMouseActivatesOnRelease(page, "utility");
  });

  test("[TT-P06] Visible labels are part of the trigger names", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectLabelsInNames(page, {
      fields: [],
      buttons: textTriggers(page),
    });
  });
});

describe("test pattern", () => {
  test("[TT-P01] The pointer moves onto each tooltip without hiding it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectEachHoverable(page, "test");
  });

  /**
   * Scenario: measure every trigger, footer link and utility button.
   * Expected: each is at least 24px square or spaced apart, the footer
   * contact links included.
   */
  test(
    "[TT-P04] Every trigger and footer link is at least 24px or spaced apart",
    { tags: ["FT-CONTACT-TARGET-SIZE"] },
    async ({ page, openTooltip }) => {
      await openTooltip("test");
      await expectTargetsMeetMinimumSize(
        page,
        "#tooltip-example :is(button, a[href], .usa-tooltip__trigger)",
      );
    },
  );

  test("[TT-P05] Mouse activation happens on release and moving off cancels it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectMouseActivatesOnRelease(page, "test");
  });

  test("[TT-P06] Visible labels are part of the trigger names", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectLabelsInNames(page, {
      fields: [],
      buttons: textTriggers(page),
    });
  });
});

describe("no-wrapper test pattern", () => {
  test("[TT-P01] The pointer moves onto each tooltip without hiding it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("no-wrapper");
    await expectEachHoverable(page, "no-wrapper");
  });
});

describe("non-button test pattern", () => {
  test("[TT-P01] The pointer moves onto each tooltip without hiding it", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectEachHoverable(page, "non-button");
  });

  test("[TT-P04] Every trigger is at least 24px or spaced apart", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectTargetsMeetMinimumSize(page, ".usa-tooltip__trigger");
  });

  test("[TT-P06] Visible labels are part of the trigger names", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectLabelsInNames(page, {
      fields: [],
      buttons: textTriggers(page),
    });
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the first trigger hides its tooltip as soon as the pointer
   * leaves the trigger.
   * Expected: the hoverable check rejects the tooltip once the pointer moves
   * onto it.
   */
  test(
    "[TT-P01] A tooltip that hides when the pointer leaves its trigger fails the hoverable check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await triggerAt(page, 0).evaluate((trigger) =>
        trigger.addEventListener("mouseleave", () =>
          document
            .getElementById(trigger.getAttribute("aria-describedby"))
            .classList.remove("is-visible"),
        ),
      );
      await expect(expectHoverable(page, 0)).rejects.toThrow(
        "Shown tooltips with the pointer on the middle of the Show on top tooltip",
      );
    },
  );

  /**
   * Scenario: on a paused clock, each tooltip hides itself five seconds
   * after the pointer reaches its trigger.
   * Expected: the persistence check rejects the first tooltip after the
   * minute's rest.
   */
  test(
    "[TT-P02] A tooltip that hides itself after a delay fails the persistence check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await pauseClock(page);
      await openTooltip("default");
      await page.evaluate(() =>
        document.addEventListener("mouseover", (event) => {
          const trigger = event.target.closest(".usa-tooltip__trigger");
          if (trigger)
            setTimeout(
              () =>
                document
                  .getElementById(trigger.getAttribute("aria-describedby"))
                  .classList.remove("is-visible"),
              5000,
            );
        }),
      );
      await expect(expectHoverPersists(page, "default")).rejects.toThrow(
        "Shown tooltips a minute after pointing at Show on top",
      );
    },
  );

  /**
   * Scenario: a window listener stops every Escape keydown before it
   * reaches the page.
   * Expected: the Escape check rejects the tooltip still shown under the
   * pointer.
   */
  test(
    "[TT-P03] A tooltip that ignores Escape fails the Escape check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.evaluate(() =>
        window.addEventListener(
          "keydown",
          (event) => {
            if (event.key === "Escape") event.stopImmediatePropagation();
          },
          true,
        ),
      );
      await expect(
        expectEscapeHidesUnderPointer(page, "default"),
      ).rejects.toThrow(
        "Shown tooltips after Escape with the pointer on Show on top",
      );
    },
  );

  /**
   * Scenario: a window listener stops each Escape keydown while the pointer
   * is on a tooltip, so Escape still works with the pointer on a trigger.
   * Expected: the Escape check rejects the tooltip still shown under the
   * pointer.
   */
  test(
    "[TT-P03] A tooltip that ignores Escape under the pointer fails the Escape check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.evaluate(() =>
        window.addEventListener(
          "keydown",
          (event) => {
            if (
              event.key === "Escape" &&
              document.querySelector(".usa-tooltip__body:hover")
            )
              event.stopImmediatePropagation();
          },
          true,
        ),
      );
      await expect(
        expectEscapeHidesUnderPointer(page, "default"),
      ).rejects.toThrow(
        "The Show on top tooltip must hide after Escape with the pointer on it",
      );
    },
  );

  /**
   * Scenario: the triggers get a 6px font and no padding, and the rows
   * around them lose their margins.
   * Expected: the target size check rejects triggers that are too small and
   * too close together.
   */
  test(
    "[TT-P04] A row of tiny triggers packed together fails the target size check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.addStyleTag({
        content:
          "#tooltip-example div { margin: 0 !important; } .usa-tooltip__trigger { font-size: 6px !important; padding: 0 !important; }",
      });
      await expect(
        expectTargetsMeetMinimumSize(page, ".usa-tooltip__trigger"),
      ).rejects.toThrow(/circle meets|covered/);
    },
  );

  /**
   * Scenario: the first trigger clicks itself as soon as the mouse button
   * goes down.
   * Expected: the release check rejects the click while the button is still
   * down.
   */
  test(
    "[TT-P05] A trigger that activates on mouse down fails the release check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await triggerAt(page, 0).evaluate((trigger) =>
        trigger.addEventListener("mousedown", () => trigger.click()),
      );
      await expect(
        expectMouseActivatesOnRelease(page, "default"),
      ).rejects.toThrow("Clicks on press of Show on top");
    },
  );

  /**
   * Scenario: the first trigger is named by its tooltip text, dropping its
   * visible label from its name.
   * Expected: the label in name check rejects the trigger.
   */
  test(
    "[TT-P06] A trigger named by its tooltip text fails the label in name check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await triggerAt(page, 0).evaluate((trigger) =>
        trigger.setAttribute("aria-label", "Top"),
      );
      await expect(
        expectLabelsInNames(page, { fields: [], buttons: textTriggers(page) }),
      ).rejects.toThrow('"Top" lacks "Show on top"');
    },
  );
});
