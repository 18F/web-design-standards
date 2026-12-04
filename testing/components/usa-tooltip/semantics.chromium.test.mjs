import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { focusEachTrigger } from "#components/usa-tooltip/assertions.mjs";
import { expectShown, shipped } from "#components/usa-tooltip/tooltips.mjs";

const tooltipExposure = async (page, id) => {
  const { ignored, role } = await axProperties(page, `[id="${id}"]`);
  return { ignored, role: ignored ? undefined : role };
};

/**
 * Scenario: read what Chromium hands to screen readers for each trigger and
 * its tooltip on load, with focus on the trigger and after Escape.
 * Expected: each trigger is focusable and described by its tooltip's ID; the
 * tooltip is left out of the tree until shown, then exposed with the tooltip
 * role, and left out again once Escape hides it.
 */
async function expectTreeFollowsTooltips(page, variant) {
  const ids = await page
    .locator(".usa-tooltip__trigger")
    .evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("aria-describedby")),
    );
  for (const [index, id] of ids.slice(0, shipped[variant].length).entries()) {
    const { name } = shipped[variant][index];
    expect(
      await axProperties(page, `[aria-describedby="${id}"]`),
      `The ${name} trigger in the accessibility tree`,
    ).toMatchObject({ ignored: false, focusable: true, describedby: id });
    expect(
      await tooltipExposure(page, id),
      `The ${name} tooltip on load`,
    ).toEqual({ ignored: true, role: undefined });
  }
  await focusEachTrigger(page, variant, async (index, label) => {
    await expect
      .poll(() => tooltipExposure(page, ids[index]), {
        message: `The ${label} tooltip with focus on its trigger`,
      })
      .toEqual({ ignored: false, role: "tooltip" });
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape on ${label}`);
    await expect
      .poll(() => tooltipExposure(page, ids[index]), {
        message: `The ${label} tooltip after Escape`,
      })
      .toEqual({ ignored: true, role: undefined });
  });
}

describe("default variant", () => {
  test("[TT-S03] The accessibility tree exposes each tooltip only while shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTreeFollowsTooltips(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-S03] The accessibility tree exposes each tooltip only while shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTreeFollowsTooltips(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-S03] The accessibility tree exposes each tooltip only while shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectTreeFollowsTooltips(page, "test");
  });
});

describe("non-button test pattern", () => {
  test("[TT-S03] The accessibility tree exposes each tooltip only while shown", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectTreeFollowsTooltips(page, "non-button");
  });
});
