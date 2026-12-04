import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectIndicatorFits,
  lengthenHeading,
} from "#components/usa-step-indicator/fit.mjs";
import { inBothLayouts } from "#components/usa-step-indicator/steps.mjs";

/**
 * Scenario: at 320px, where the step labels and counters are hidden, measure
 * the segments and the heading's parts.
 * Expected: every segment and the heading's step number, step total and step
 * label lie inside the viewport, painted, unclipped and clear of each other,
 * without horizontal scrolling.
 */
async function expectFitsAtNarrowWidth(page, variant) {
  await page.setViewportSize(narrowViewport);
  await expectIndicatorFits(page, variant);
}

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page, then measure at 1280px, where the step labels
 * and counters show, and again at 320px.
 * Expected: the segments and heading still fit, each shown step label stays
 * painted, unclipped, clear of the other labels and inside its own segment,
 * and each shown counter stays within its segment's sides, clear of the next
 * counter and its label.
 */
async function expectTextSpacingFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await inBothLayouts(page, () => expectIndicatorFits(page, variant));
}

describe("default variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectFitsAtNarrowWidth(page, "default");
  });

  test("[SI-R01] A heading with a long step label wraps inside 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await lengthenHeading(page);
    await expectFitsAtNarrowWidth(page, "default");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectTextSpacingFits(page, "default");
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectFitsAtNarrowWidth(page, "center-counters-sm");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectTextSpacingFits(page, "center-counters-sm");
  });
});

describe("center-counters variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectFitsAtNarrowWidth(page, "center-counters");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectTextSpacingFits(page, "center-counters");
  });
});

describe("center-no-labels variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await expectFitsAtNarrowWidth(page, "center-no-labels");
  });

  test("[SI-R02] Text spacing keeps the heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await expectTextSpacingFits(page, "center-no-labels");
  });
});

describe("center variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectFitsAtNarrowWidth(page, "center");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectTextSpacingFits(page, "center");
  });
});

describe("counters-sm variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectFitsAtNarrowWidth(page, "counters-sm");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectTextSpacingFits(page, "counters-sm");
  });
});

describe("counters variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectFitsAtNarrowWidth(page, "counters");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectTextSpacingFits(page, "counters");
  });
});

describe("no-labels variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await expectFitsAtNarrowWidth(page, "no-labels");
  });

  test("[SI-R02] Text spacing keeps the heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await expectTextSpacingFits(page, "no-labels");
  });
});

describe("short variant", () => {
  test("[SI-R01] The segments and heading fit at 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectFitsAtNarrowWidth(page, "short");
  });

  test("[SI-R02] Text spacing keeps the step labels and heading readable", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectTextSpacingFits(page, "short");
  });
});

/**
 * Negative controls break one layout detail and prove the named check
 * rejects it.
 * Scenario: a step indicator example with one layout detail broken, as each
 * control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px each segment keeps a 100px minimum width, so the five
   * segments need 500px and the last ones run past the right edge.
   * Expected: the fit check reports the segments outside the viewport.
   */
  test("[SI-R01] A segment list too wide for the 320px viewport fails the fit check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content: ".usa-step-indicator__segment { min-width: 100px; }",
    });
    await expect(expectFitsAtNarrowWidth(page, "default")).rejects.toThrow(
      /Segment 4 spans/,
    );
  });

  /**
   * Scenario: at 320px the long heading label may not wrap, so it runs past
   * the right edge, where the body's overflow-x: hidden cuts it off.
   * Expected: the fit check reports the label ending outside the viewport.
   */
  test("[SI-R01] A heading label that does not wrap at 320px fails the fit check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await lengthenHeading(page);
    await page.addStyleTag({
      content: ".usa-step-indicator__heading-text { white-space: nowrap; }",
    });
    await expect(expectFitsAtNarrowWidth(page, "default")).rejects.toThrow(
      /ends outside the viewport/,
    );
  });

  /**
   * Scenario: with text spacing applied at 1280px, each step label is held
   * to one line's height with hidden overflow, so the wrapped labels lose
   * their second line.
   * Expected: the text spacing check reports the clipped label text.
   */
  test("[SI-R02] A step label held to one line fails the text spacing check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content:
        "main .usa-step-indicator__segment-label { height: 1em !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingFits(page, "default")).rejects.toThrow(
      /Text is clipped by SPAN/,
    );
  });

  /**
   * Scenario: with text spacing applied at 1280px, the last segment may
   * shrink below its content and its label may not wrap, so "Review and
   * submit" runs past the right edge of its segment, where no other label
   * overlaps it.
   * Expected: the text spacing check reports the label text extending past
   * its segment.
   */
  test("[SI-R02] A step label wider than its segment fails the text spacing check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content:
        "main .usa-step-indicator__segment:last-child { min-width: 0 !important; } main .usa-step-indicator__segment:last-child .usa-step-indicator__segment-label { white-space: nowrap !important; }",
    });
    await expect(expectTextSpacingFits(page, "default")).rejects.toThrow(
      /Label 5 text extends past its segment/,
    );
  });
});
