import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import {
  expectDisabledUseGrayText,
  expectForcedColorsApplied,
} from "#support/forced-colors.mjs";
import {
  expectForcedBoundariesAndRings,
  expectForcedCurrentSegmentDistinct,
} from "#components/usa-button-group/assertions.mjs";

/**
 * Scenario: emulate forced colors on the default story, check that the
 * browser substitutes system colors, then sample each enabled button's edge
 * and label and Tab onto each focusable button.
 * Expected: edges, labels and focus rings stay visible with the system
 * palette in place.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[BG-V07] Forced colors keep button boundaries, labels and focus rings visible", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("default");
      await expectForcedBoundariesAndRings(page);
    });
  },
);

/**
 * Scenario: emulate forced colors on the segmented story, where neighbors
 * overlap by the shared stroke and the first group fills its current segment.
 * Expected: edges, labels and complete focus rings stay visible, and the
 * current segment still stands apart from the others.
 */
describe(
  "segmented variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    /**
     * Scenario: emulate forced colors, sample every enabled segment's edge
     * and label, then Tab onto each segment.
     * Expected: each edge is at least 3:1 against the page, each label at
     * least 4.5:1, and focus paints a ring over the neighboring segments.
     */
    test("[BG-V07] Forced colors keep button boundaries, labels and focus rings visible", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("segmented");
      await expectForcedBoundariesAndRings(page, { complete: true });
    });

    /**
     * Scenario: emulate forced colors and read the label and fill of the
     * first group's filled Map segment and of its outline neighbors.
     * Expected: Map differs from each of them by at least 3:1 in label or
     * fill lightness, as it does without forced colors.
     */
    test(
      "[BG-V09] Forced colors keep the current segment distinct from the others",
      { tags: ["BG-CURRENT-FILL-FORCED-COLORS"] },
      async ({ page, openButtonGroup }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openButtonGroup("segmented");
        await expectForcedCurrentSegmentDistinct(page);
      },
    );
  },
);

/**
 * Scenario: emulate forced colors on the text-wrapping story, sample each
 * enabled button's edge and label, then Tab onto each button.
 * Expected: edges, labels and focus rings stay visible on the wrapped
 * buttons with the system palette in place.
 */
describe(
  "text-wrapping variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[BG-V07] Forced colors keep button boundaries, labels and focus rings visible", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("text-wrapping");
      await expectForcedBoundariesAndRings(page);
    });
  },
);

/**
 * Scenario: emulate forced colors on the nested story, sample each enabled
 * button's edge and label, then Tab onto each button.
 * Expected: edges, labels and focus rings stay visible in the outer and the
 * nested groups with the system palette in place.
 */
describe(
  "nested variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[BG-V07] Forced colors keep button boundaries, labels and focus rings visible", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("nested");
      await expectForcedBoundariesAndRings(page);
    });
  },
);

/**
 * Scenario: emulate forced colors on each disabled configuration and read
 * every button's text and border colors.
 * Expected: disabled and aria-disabled buttons paint text and border in
 * GrayText, like native disabled controls, and enabled buttons do not.
 */
describe(
  "disabled configurations in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[BG-V08] Forced colors paint disabled buttons in GrayText", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("disabled");
      await expectDisabledUseGrayText(page, { selector: ".usa-button" });
    });

    test("[BG-V08] Forced colors paint aria-disabled buttons in GrayText", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("aria-disabled");
      await expectDisabledUseGrayText(page, { selector: ".usa-button" });
    });

    test("[BG-V08] Forced colors paint disabled segments in GrayText", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("segmented-disabled");
      await expectDisabledUseGrayText(page, { selector: ".usa-button" });
    });

    /**
     * Scenario: emulate forced colors on the segmented story with every
     * segment aria-disabled, including the outline ones, and read each
     * segment's text and border colors.
     * Expected: every aria-disabled segment, filled or outline, paints text
     * and border in GrayText, like a native disabled segment.
     */
    test(
      "[BG-V08] Forced colors paint aria-disabled segments in GrayText",
      { tags: ["BT-OUTLINE-DISABLED-FORCED-COLORS"] },
      async ({ page, openButtonGroup }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openButtonGroup("segmented-aria-disabled");
        await expectDisabledUseGrayText(page, { selector: ".usa-button" });
      },
    );
  },
);

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe(
  "negative controls",
  { tags: ["control", "WEBKIT-FORCED-COLORS"] },
  () => {
    /**
     * Scenario: emulate forced colors on the default story and repaint every
     * button border in the Canvas page color.
     * Expected: the forced-colors boundary check rejects the Back button.
     */
    test("[BG-V07] A border in the page color fails the forced-colors boundary check", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-button { border-color: Canvas !important; }",
      });
      await expect(expectForcedBoundariesAndRings(page)).rejects.toThrow(
        /Back in group 1 \w+ boundary/,
      );
    });

    /**
     * Scenario: emulate forced colors on the aria-disabled configuration and
     * paint the aria-disabled Continue button's text black with
     * forced-color-adjust: none.
     * Expected: the GrayText check rejects the Continue text.
     */
    test("[BG-V08] An aria-disabled button in normal text color fails the GrayText check", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("aria-disabled");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          '.usa-button[aria-disabled="true"] { forced-color-adjust: none; color: rgb(0, 0, 0) !important; }',
      });
      await expect(
        expectDisabledUseGrayText(page, { selector: ".usa-button" }),
      ).rejects.toThrow(/Continue text must use GrayText/);
    });

    /**
     * Scenario: emulate forced colors on the segmented story. First invert the
     * filled Map segment into ButtonText with a ButtonFace label, then paint it
     * exactly like its Hybrid neighbor.
     * Expected: the check accepts the inverted Map and rejects the copy of
     * Hybrid.
     */
    test("[BG-V09] The current segment check accepts an inverted segment and rejects one painted like the others", async ({
      page,
      openButtonGroup,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("segmented");
      const filled =
        ".usa-button-group--segmented:first-of-type > li > .usa-button:not(.usa-button--outline)";
      const inverted = await page.addStyleTag({
        content: `${filled} { forced-color-adjust: none; background-color: ButtonText !important; color: ButtonFace !important; }`,
      });
      await expectForcedCurrentSegmentDistinct(page);
      await inverted.evaluate((element) => element.remove());
      await page.addStyleTag({
        content: `${filled} { forced-color-adjust: none; background-color: ButtonFace !important; color: ButtonText !important; }`,
      });
      await expect(expectForcedCurrentSegmentDistinct(page)).rejects.toThrow(
        /Map in group 1 and Hybrid must differ in lightness/,
      );
    });
  },
);

describe("positive controls", () => {
  /**
   * Scenario: emulate forced colors on the segmented story with every segment
   * aria-disabled, and paint the aria-disabled outline segments' text and
   * border in GrayText, as the outline inverse button's rule does.
   * Expected: the GrayText check accepts them, so its rejection of the shipped
   * outline segments is not a measuring fault.
   */
  test(
    "[BG-V08] An aria-disabled outline segment in GrayText passes the GrayText check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openButtonGroup }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openButtonGroup("segmented-aria-disabled");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          '.usa-button--outline[aria-disabled="true"] { color: GrayText !important; border-color: GrayText !important; }',
      });
      await expectDisabledUseGrayText(page, { selector: ".usa-button" });
    },
  );
});
