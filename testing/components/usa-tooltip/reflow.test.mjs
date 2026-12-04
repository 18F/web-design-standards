import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectEachTooltipFits } from "#components/usa-tooltip/assertions.mjs";

/**
 * Scenario: at 320px, Tab onto each trigger, the edge ones included.
 * Expected: each shown tooltip stays between the viewport's edges and below
 * the top of the page, shows all its text and leaves its trigger uncovered,
 * so no tooltip needs horizontal scrolling to read.
 */
async function expectTooltipsFitNarrow(page, variant) {
  await expectEachTooltipFits(page, variant);
}

/**
 * Scenario: apply the criterion's line, paragraph, letter and word spacing,
 * then Tab onto each trigger.
 * Expected: each shown tooltip still fits the viewport, shows all its text
 * and leaves its trigger uncovered.
 */
async function expectTextSpacingFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectEachTooltipFits(page, variant);
}

describe("default variant", () => {
  test("[TT-R01] Each tooltip fits beside its trigger at 320px", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTooltip("default");
    await expectTooltipsFitNarrow(page, "default");
  });

  test("[TT-R02] Text spacing keeps each tooltip readable beside its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTextSpacingFits(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-R01] Each tooltip fits beside its trigger at 320px", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTooltip("utility");
    await expectTooltipsFitNarrow(page, "utility");
  });

  test("[TT-R02] Text spacing keeps each tooltip readable beside its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTextSpacingFits(page, "utility");
  });
});

describe("test pattern", () => {
  /**
   * Scenario: at 320px, Tab onto each footer link and utility button, so
   * focus reaches the Show on top button while it is still below the screen.
   * Expected: each shown tooltip, the long ones included, stays inside the
   * viewport beside its trigger once the trigger scrolls into view.
   */
  test(
    "[TT-R01] Each tooltip fits beside its trigger at 320px",
    { tags: ["TT-OFFSCREEN-TRIGGER-POSITION"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(narrowViewport);
      await openTooltip("test");
      await expectTooltipsFitNarrow(page, "test");
    },
  );

  test("[TT-R02] Text spacing keeps each tooltip readable beside its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectTextSpacingFits(page, "test");
  });
});

describe("no-wrapper test pattern", () => {
  test("[TT-R01] Each tooltip fits beside its trigger at 320px", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTooltip("no-wrapper");
    await expectTooltipsFitNarrow(page, "no-wrapper");
  });

  test("[TT-R02] Text spacing keeps each tooltip readable beside its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("no-wrapper");
    await expectTextSpacingFits(page, "no-wrapper");
  });
});

describe("non-button test pattern", () => {
  test("[TT-R01] Each tooltip fits beside its trigger at 320px", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTooltip("non-button");
    await expectTooltipsFitNarrow(page, "non-button");
  });

  /**
   * Scenario: apply text spacing, which widens the icon's tooltip past the
   * room above and below the icon, then Tab onto each trigger.
   * Expected: each tooltip, the icon's included, sits beside its trigger
   * without covering it.
   */
  test(
    "[TT-R02] Text spacing keeps each tooltip readable beside its trigger",
    { tags: ["TT-ICON-SIDE-POSITION"] },
    async ({ page, openTooltip }) => {
      await openTooltip("non-button");
      await expectTextSpacingFits(page, "non-button");
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: at 320px, the default story's tooltips are shifted 20rem right.
   * Expected: the fit check rejects the first tooltip, which ends past
   * the right edge.
   */
  test(
    "[TT-R01] A tooltip pushed past the right edge fails the fit check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(narrowViewport);
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__body { translate: 20rem !important; }",
      });
      await expect(expectTooltipsFitNarrow(page, "default")).rejects.toThrow(
        /"Top" ends outside the viewport: it spans \d+ to \d+px of 320px/,
      );
    },
  );

  /**
   * Scenario: at 320px, the default story's tooltips are pinned over their
   * triggers.
   * Expected: the fit check rejects the first tooltip, which covers its
   * trigger.
   */
  test(
    "[TT-R01] A tooltip that covers its trigger fails the fit check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(narrowViewport);
      await openTooltip("default");
      await page.addStyleTag({
        content:
          ".usa-tooltip__body { inset: 0 !important; margin: 0 !important; }",
      });
      await expect(expectTooltipsFitNarrow(page, "default")).rejects.toThrow(
        /"Top" tooltip must not overlap its trigger/,
      );
    },
  );

  /**
   * Scenario: at 320px, each shown tooltip in the default story carries a
   * transparent strip reaching 20rem past its right edge.
   * Expected: the fit check rejects the first tooltip, which leaves the page
   * wider than the viewport though its own box fits.
   */
  test(
    "[TT-R01] A tooltip that widens the page fails the fit check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(narrowViewport);
      await openTooltip("default");
      await page.addStyleTag({
        content:
          '.usa-tooltip__body.is-visible::after { content: ""; position: absolute; left: 100%; width: 20rem; height: 1px; }',
      });
      await expect(expectTooltipsFitNarrow(page, "default")).rejects.toThrow(
        /"Top" tooltip makes the page \d+px wide in a 320px viewport/,
      );
    },
  );

  /**
   * Scenario: the default story's tooltips get a fixed 1rem height, then the
   * text spacing overrides.
   * Expected: the text spacing check rejects the first tooltip, whose taller
   * line spills past its background.
   */
  test(
    "[TT-R02] A fixed tooltip height fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__body { height: 1rem !important; }",
      });
      await expect(expectTextSpacingFits(page, "default")).rejects.toThrow(
        /"Top" tooltip spills its text past its background/,
      );
    },
  );
});
