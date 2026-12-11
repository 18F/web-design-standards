import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import {
  beforeTooltips,
  focusEachTrigger,
} from "#components/usa-tooltip/assertions.mjs";
import {
  expectShown,
  hoverTrigger,
  hoverableIndexes,
  pointAway,
  shipped,
  tooltipStates,
  triggerAt,
  triggers,
} from "#components/usa-tooltip/tooltips.mjs";

/**
 * Scenario: read each trigger's role and name from its accessibility
 * snapshot, then follow its aria-describedby.
 * Expected: the story renders exactly the triggers it ships; each keeps a
 * role and its own label as its name, drops its title, and points to one
 * element with the tooltip role that holds the tooltip text, so the text is
 * a description, never the name.
 */
async function expectTriggersNamedAndDescribed(page, variant) {
  const expected = shipped[variant];
  expect(await triggers(page).count(), "Trigger count").toBe(expected.length);
  for (const [index, { role, name, tooltip }] of expected.entries()) {
    const trigger = triggerAt(page, index);
    const [line] = (await trigger.ariaSnapshot()).split("\n");
    const [, exposedRole, exposedName] = line.match(/^- ([\w-]+) "(.*)"/) ?? [];
    expect(
      exposedRole && exposedRole !== "generic",
      `The ${name} trigger must have a role: ${line}`,
    ).toBe(true);
    if (role) expect(exposedRole, `The ${name} trigger role`).toBe(role);
    expect(exposedName, `The ${name} trigger name`).toBe(name);
    const reference = await trigger.evaluate((element) => {
      const matches = document.querySelectorAll(
        `[id="${element.getAttribute("aria-describedby")}"]`,
      );
      return {
        title: element.getAttribute("title"),
        matches: matches.length,
        role: matches[0]?.getAttribute("role"),
        text: matches[0]?.textContent,
      };
    });
    expect(reference, `The ${name} trigger's tooltip`).toEqual({
      title: null,
      matches: 1,
      role: "tooltip",
      text: tooltip,
    });
  }
}

const exposureProblems = async (page) =>
  (await tooltipStates(page)).flatMap(({ shown, exposed }, index) =>
    shown === exposed
      ? []
      : [
          `Tooltip ${index + 1} is ${shown ? "shown" : "not shown"} but ${exposed ? "exposed" : "aria-hidden"}`,
        ],
  );

/**
 * Waits until every tooltip is aria-hidden exactly while it is not shown.
 * showToolTip exposes the tooltip 20 ms before it paints, so the states
 * settle rather than match at once.
 */
async function expectExposureMatchesShown(page, moment) {
  await expect
    .poll(() => exposureProblems(page), {
      message: `Tooltip exposure ${moment}`,
    })
    .toEqual([]);
}

/**
 * Scenario: on load; Tab onto each trigger and press Escape; then point at
 * each trigger that pointing at shows and move the pointer away.
 * Expected: at every step each tooltip is exposed to assistive technology
 * exactly while it is shown, so a hidden tooltip is never read and a shown
 * one always is.
 */
async function expectExposureFollowsVisibility(page, variant) {
  await expectExposureMatchesShown(page, "on load");
  await focusEachTrigger(page, variant, async (index, label) => {
    await expectExposureMatchesShown(page, `with focus on ${label}`);
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape on ${label}`);
    await expectExposureMatchesShown(page, `after Escape on ${label}`);
  });
  await beforeTooltips(page).focus();
  for (const index of hoverableIndexes(variant)) {
    await hoverTrigger(page, index);
    await expectExposureMatchesShown(page, `with the pointer on ${index + 1}`);
    await pointAway(page);
    await expectExposureMatchesShown(page, "with the pointer away");
  }
}

describe("default variant", () => {
  test("[TT-S01] Each trigger keeps its name and points to a tooltip holding its text", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTriggersNamedAndDescribed(page, "default");
  });

  test("[TT-S02] Each tooltip is hidden from assistive technology exactly while not shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectExposureFollowsVisibility(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-S01] Each trigger keeps its name and points to a tooltip holding its text", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTriggersNamedAndDescribed(page, "utility");
  });

  test("[TT-S02] Each tooltip is hidden from assistive technology exactly while not shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectExposureFollowsVisibility(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-S01] Each trigger keeps its name and points to a tooltip holding its text", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectTriggersNamedAndDescribed(page, "test");
  });

  test("[TT-S02] Each tooltip is hidden from assistive technology exactly while not shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectExposureFollowsVisibility(page, "test");
  });
});

describe("no-wrapper test pattern", () => {
  /**
   * Scenario: count the triggers the no-wrapper story renders and inspect the
   * button and link it authors.
   * Expected: exactly those two triggers, each named by its label and
   * described by its tooltip.
   */
  test(
    "[TT-S01] Each trigger keeps its name and points to a tooltip holding its text",
    { tags: ["TT-NO-WRAPPER-LINK-UNCLOSED"] },
    async ({ page, openTooltip }) => {
      await openTooltip("no-wrapper");
      await expectTriggersNamedAndDescribed(page, "no-wrapper");
    },
  );
});

describe("non-button test pattern", () => {
  /**
   * Scenario: inspect the icon, link and span triggers.
   * Expected: each is exposed with a role and named by its label, the span
   * included, and each points to its tooltip.
   */
  test(
    "[TT-S01] Each trigger keeps its name and points to a tooltip holding its text",
    { tags: ["TT-SPAN-NAME-MISSING"] },
    async ({ page, openTooltip }) => {
      await openTooltip("non-button");
      await expectTriggersNamedAndDescribed(page, "non-button");
    },
  );

  test("[TT-S02] Each tooltip is hidden from assistive technology exactly while not shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectExposureFollowsVisibility(page, "non-button");
  });
});
