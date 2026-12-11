import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import {
  currentPosition,
  examples,
  expectedHeading,
  inBothLayouts,
  segments,
  spokenLabel,
} from "#components/usa-step-indicator/steps.mjs";

const segmentList = ".usa-step-indicator__segments";

/**
 * Asserts that the segment list is an ordered list (an ol element) whose
 * items read each step's label and, for every step but the current one, its
 * hidden status text. Playwright computes these roles from the DOM and ARIA
 * in every browser; it does not apply WebKit's platform rule that can drop
 * the list role when list-style is none, which only the VoiceOver walk
 * observes.
 */
async function expectSegmentList(page, variant) {
  const { steps } = examples[variant];
  expect(
    await page.locator(segmentList).evaluate((list) => list.tagName),
    "Segment list element",
  ).toBe("OL");
  const [list, ...items] = (
    await page.locator(segmentList).ariaSnapshot()
  ).split("\n");
  expect(list, "Segment list role").toBe("- list:");
  expect(items, "Segment list items").toHaveLength(steps.length);
  steps.forEach((step, index) =>
    expect(items[index], `${step.label} item`).toBe(
      `  - listitem: ${spokenLabel(step)}`,
    ),
  );
}

/**
 * The aria-current value of each segment in order. Neither Playwright's
 * accessibility snapshot nor Chromium's protocol reports aria-current, so the
 * attribute is read from the DOM.
 */
const currentMarks = (page) =>
  page
    .locator(segments)
    .evaluateAll((items) =>
      items.map((item) => item.getAttribute("aria-current")),
    );

/**
 * Asserts that every segment is still a list item in the accessibility tree
 * and that exactly one, the one with the current class at the variant's
 * current position, carries aria-current="true".
 */
async function expectOnlyCurrentStepMarked(page, variant) {
  const { steps } = examples[variant];
  expect(
    await page.locator(segmentList).getByRole("listitem").count(),
    "Segments in the accessibility tree",
  ).toBe(steps.length);
  expect(
    await currentMarks(page),
    "The aria-current value of each segment",
  ).toEqual(
    steps.map((_, index) =>
      index === currentPosition(variant) - 1 ? "true" : null,
    ),
  );
  expect(
    await page
      .locator(`${segments}[aria-current="true"]`)
      .evaluate((item) =>
        item.classList.contains("usa-step-indicator__segment--current"),
      ),
    "The marked segment must be the one drawn as current",
  ).toBe(true);
}

/**
 * Asserts that a segment list with no visible labels either is hidden from
 * screen readers, so the heading alone names the step, or marks the current
 * step with aria-current="true" so the blank items still say which is
 * current.
 */
async function expectUnlabeledListMarksCurrent(page, variant) {
  const hidden = await page
    .locator(segmentList)
    .evaluate((list) => list.closest('[aria-hidden="true"]') !== null);
  if (hidden) return;
  expect(
    await currentMarks(page),
    "The aria-current value of each segment of the shown list",
  ).toEqual(
    examples[variant].steps.map((_, index) =>
      index === currentPosition(variant) - 1 ? "true" : null,
    ),
  );
}

/**
 * Asserts that the indicator's heading is a level-4 heading whose name is
 * "Step", the current position, "of" the step count, then the current step's
 * label.
 */
async function expectStepHeading(page, variant) {
  expect(
    await page.locator(".usa-step-indicator__heading").ariaSnapshot(),
    "Indicator heading",
  ).toBe(`- heading "${expectedHeading(variant)}" [level=4]`);
}

describe("default variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectSegmentList(page, "default");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "default"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await inBothLayouts(page, () => expectStepHeading(page, "default"));
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectSegmentList(page, "center-counters-sm");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "center-counters-sm"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await inBothLayouts(page, () =>
      expectStepHeading(page, "center-counters-sm"),
    );
  });
});

describe("center-counters variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectSegmentList(page, "center-counters");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "center-counters"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await inBothLayouts(page, () => expectStepHeading(page, "center-counters"));
  });
});

describe("center-no-labels variant", () => {
  /**
   * The template sets aria-current only with showLabels and aria-hidden only
   * with noLabels, and the story data sets showLabels false and never sets
   * noLabels.
   * Scenario: the centered story without labels, at 1280px and 320px.
   * Expected: the blank segment list is hidden from screen readers or marks
   * the current step.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/usa-step-indicator.twig
   */
  test(
    "[SI-S03] The unlabeled segment list marks the current step or is hidden from screen readers",
    { tags: ["SI-CURRENT-STATE-MISSING"] },
    async ({ page, openStepIndicator }) => {
      await openStepIndicator("center-no-labels");
      await inBothLayouts(page, () =>
        expectUnlabeledListMarksCurrent(page, "center-no-labels"),
      );
    },
  );

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await inBothLayouts(page, () =>
      expectStepHeading(page, "center-no-labels"),
    );
  });
});

describe("center variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectSegmentList(page, "center");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "center"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await inBothLayouts(page, () => expectStepHeading(page, "center"));
  });
});

describe("counters-sm variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectSegmentList(page, "counters-sm");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "counters-sm"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await inBothLayouts(page, () => expectStepHeading(page, "counters-sm"));
  });
});

describe("counters variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectSegmentList(page, "counters");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await inBothLayouts(page, () =>
      expectOnlyCurrentStepMarked(page, "counters"),
    );
  });

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await inBothLayouts(page, () => expectStepHeading(page, "counters"));
  });
});

describe("no-labels variant", () => {
  /**
   * The template sets aria-current only with showLabels and aria-hidden only
   * with noLabels, and the story data sets showLabels false and never sets
   * noLabels.
   * Scenario: the story without labels, at 1280px and 320px.
   * Expected: the blank segment list is hidden from screen readers or marks
   * the current step.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/usa-step-indicator.twig
   */
  test(
    "[SI-S03] The unlabeled segment list marks the current step or is hidden from screen readers",
    { tags: ["SI-CURRENT-STATE-MISSING"] },
    async ({ page, openStepIndicator }) => {
      await openStepIndicator("no-labels");
      await inBothLayouts(page, () =>
        expectUnlabeledListMarksCurrent(page, "no-labels"),
      );
    },
  );

  test("[SI-S04] The level-4 heading names the current step and its position", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await inBothLayouts(page, () => expectStepHeading(page, "no-labels"));
  });
});

describe("short variant", () => {
  test("[SI-S01] The segments form an ordered list of steps with their completion status", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectSegmentList(page, "short");
  });

  test("[SI-S02] Only the current step is marked current at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await inBothLayouts(page, () => expectOnlyCurrentStepMarked(page, "short"));
  });

  /**
   * The template writes the literal text Supporting documents as the heading
   * text, whichever step is current.
   * Scenario: the three-step story with Household status current, at 1280px
   * and 320px.
   * Expected: the heading reads Step 2 of 3 Household status.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/usa-step-indicator.twig
   */
  test(
    "[SI-S04] The level-4 heading names the current step and its position",
    { tags: ["SI-HEADING-WRONG-STEP"] },
    async ({ page, openStepIndicator }) => {
      await openStepIndicator("short");
      await inBothLayouts(page, () => expectStepHeading(page, "short"));
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the hidden "completed" text from the default story's
   * first step.
   * Expected: the segment list check reports the first item without its
   * status.
   */
  test("[SI-S01] A completed step without its hidden status fails the segment list check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page
      .locator(`${segments} .usa-sr-only`)
      .first()
      .evaluate((status) => {
        status.remove();
      });
    await expect(expectSegmentList(page, "default")).rejects.toThrow(
      /Personal information item/,
    );
  });

  /**
   * Scenario: replace the default story's ordered segment list with an
   * unordered one that keeps its class and items.
   * Expected: the segment list check reports the list element.
   */
  test("[SI-S01] An unordered segment list fails the segment list check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.locator(segmentList).evaluate((list) => {
      const unordered = document.createElement("ul");
      unordered.className = list.className;
      unordered.append(...list.childNodes);
      list.replaceWith(unordered);
    });
    await expect(expectSegmentList(page, "default")).rejects.toThrow(
      /Segment list element/,
    );
  });

  /**
   * Scenario: add aria-current="true" to the default story's fourth step as
   * well as the third.
   * Expected: the current step check reports two marked segments.
   */
  test("[SI-S02] A second segment marked current fails the current step check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page
      .locator(segments)
      .nth(3)
      .evaluate((item) => {
        item.setAttribute("aria-current", "true");
      });
    await expect(expectOnlyCurrentStepMarked(page, "default")).rejects.toThrow(
      /'true', 'true'/,
    );
  });

  /**
   * Scenario: remove aria-current from the default story's current step, so
   * its exposed list marks no step.
   * Expected: the unlabeled list check reports no segment marked current.
   */
  test("[SI-S03] A shown list with no segment marked current fails the unlabeled list check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page
      .locator(segments)
      .nth(2)
      .evaluate((item) => {
        item.removeAttribute("aria-current");
      });
    await expect(
      expectUnlabeledListMarksCurrent(page, "default"),
    ).rejects.toThrow(/\[ null, null, null, null, null \]/);
  });

  /**
   * Scenario: replace the default story's heading text with the next step's
   * label.
   * Expected: the heading check reports the heading naming the wrong step.
   */
  test("[SI-S04] A heading naming another step fails the heading check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.locator(".usa-step-indicator__heading-text").evaluate((text) => {
      text.textContent = "Signature";
    });
    await expect(expectStepHeading(page, "default")).rejects.toThrow(
      /Step 3 of 5 Signature/,
    );
  });
});

/**
 * Positive controls show that a fix the unlabeled list check asks for passes
 * it, so the tagged failures are the component's and not the check's.
 * Scenario: a story with one detail repaired, as each control describes.
 * Expected: the named check accepts the repaired detail.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: set aria-hidden="true" on the no-labels story's segment list,
   * as the template does when noLabels is set.
   * Expected: the unlabeled list check accepts the hidden list.
   */
  test("[SI-S03] A hidden unlabeled segment list passes the unlabeled list check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await page.locator(segmentList).evaluate((list) => {
      list.setAttribute("aria-hidden", "true");
    });
    await expectUnlabeledListMarksCurrent(page, "no-labels");
  });

  /**
   * Scenario: set aria-current="true" on the no-labels story's current
   * segment, as the template does when showLabels is set.
   * Expected: the unlabeled list check accepts the marked list.
   */
  test("[SI-S03] An unlabeled list marking its current step passes the unlabeled list check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await page
      .locator(".usa-step-indicator__segment--current")
      .evaluate((item) => {
        item.setAttribute("aria-current", "true");
      });
    await expectUnlabeledListMarksCurrent(page, "no-labels");
  });
});
