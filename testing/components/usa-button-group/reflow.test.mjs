import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectButtonsFit } from "#components/usa-button-group/assertions.mjs";

/**
 * Scenario: at 320px, lay out the story as shipped.
 * Expected: every button lies inside the viewport with its label painted
 * inside it, unclipped, and no two buttons overlap beyond their shared
 * stroke.
 */
async function expectNarrowLayoutFits(page, variant, open) {
  await page.setViewportSize(narrowViewport);
  await open(variant);
  await expectButtonsFit(page);
}

/**
 * Scenario: apply the text spacing overrides.
 * Expected: every label stays inside its button with no clipping, overlap or
 * horizontal scrolling.
 */
async function expectTextSpacingFits(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectButtonsFit(page);
}

/** Let segmented rows wrap, as default rows do below mobile-lg. */
const wrapSegmentedRows =
  ".usa-button-group--segmented { flex-wrap: wrap !important; }";

describe("default variant", () => {
  test("[BG-R01] Every control fits at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await expectNarrowLayoutFits(page, "default", openButtonGroup);
  });

  test("[BG-R02] Text spacing keeps labels readable", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectTextSpacingFits(page);
  });
});

describe("segmented variant", () => {
  /**
   * Scenario: at 320px, lay out the nine segmented groups as shipped. Each
   * row keeps its three segments side by side.
   * Expected: every segment lies inside the viewport with its label painted
   * inside it, as the default rows do when they stack.
   */
  test(
    "[BG-R01] Every control fits at 320px",
    { tags: ["BG-SEGMENTED-ROW-CUT"] },
    async ({ page, openButtonGroup }) => {
      await expectNarrowLayoutFits(page, "segmented", openButtonGroup);
    },
  );

  test("[BG-R02] Text spacing keeps labels readable", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectTextSpacingFits(page);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-R01] Every control fits at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await expectNarrowLayoutFits(page, "text-wrapping", openButtonGroup);
  });

  test("[BG-R02] Text spacing keeps labels readable", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectTextSpacingFits(page);
  });
});

describe("nested variant", () => {
  /**
   * Scenario: at 320px, lay out the nested groups as shipped. The segmented
   * group holds a nested segmented pair beside its own two segments.
   * Expected: every control lies inside the viewport with its label painted
   * inside it.
   */
  test(
    "[BG-R01] Every control fits at 320px",
    { tags: ["BG-SEGMENTED-ROW-CUT"] },
    async ({ page, openButtonGroup }) => {
      await expectNarrowLayoutFits(page, "nested", openButtonGroup);
    },
  );

  test("[BG-R02] Text spacing keeps labels readable", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectTextSpacingFits(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px, the text-wrapping story's labels get
   * `white-space: nowrap`.
   * Expected: the reflow check rejects a long label that runs out of the
   * viewport.
   */
  test("[BG-R01] A label that cannot wrap fails the reflow check", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("text-wrapping");
    await page.addStyleTag({
      content: ".usa-button { white-space: nowrap !important; }",
    });
    await expect(expectButtonsFit(page)).rejects.toThrow(
      /ends outside the viewport/,
    );
  });

  /**
   * Scenario: the default story's Continue button is pulled 1.5rem left, so
   * it covers the end of Back by far more than a stroke.
   * Expected: the reflow check rejects Back and Continue.
   */
  test("[BG-R01] A button drawn over its neighbor fails the reflow check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content:
        ".usa-button-group__item + .usa-button-group__item .usa-button { margin-left: -1.5rem !important; }",
    });
    await expect(expectButtonsFit(page)).rejects.toThrow(
      /Buttons 1 and 2 overlap by \d+ by \d+px: Back, Continue/,
    );
  });

  /**
   * Scenario: at 1280px, where neighboring segments share one 2px stroke,
   * the last segment of each segmented group is pulled 3px left instead of
   * 1px, so it overlaps the segment before it by two strokes.
   * Expected: the reflow check rejects Hybrid and Satellite in the first
   * group, which overlap by 4px.
   */
  test("[BG-R01] A segment overlapping its neighbor by two strokes at 1280px fails the reflow check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page.addStyleTag({
      content:
        ".usa-button-group--segmented .usa-button-group__item:last-child > .usa-button { margin-left: -3px !important; }",
    });
    await expect(expectButtonsFit(page)).rejects.toThrow(
      /Overlaps: Buttons 2 and 3 overlap by 4 by \d+px: Hybrid, Satellite/,
    );
  });

  /**
   * Scenario: the default story's buttons get a fixed 5rem width that clips
   * their labels, then the text spacing overrides.
   * Expected: the text spacing check rejects the clipped text.
   */
  test("[BG-R02] A fixed button width that clips its label fails the text spacing check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content:
        ".usa-button { width: 5rem !important; white-space: nowrap !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingFits(page)).rejects.toThrow(
      /Text is clipped by BUTTON: Continue/,
    );
  });
});

describe("positive controls", () => {
  /**
   * Scenario: at 320px, let the segmented story's rows wrap, so each segment
   * that does not fit moves onto a line of its own.
   * Expected: the reflow check accepts it, so its rejection of the shipped
   * rows is not a measuring fault.
   */
  test(
    "[BG-R01] A segmented row that wraps passes the reflow check",
    { tags: ["control"] },
    async ({ page, openButtonGroup }) => {
      await page.setViewportSize(narrowViewport);
      await openButtonGroup("segmented");
      await page.addStyleTag({ content: wrapSegmentedRows });
      await expectButtonsFit(page);
    },
  );

  /**
   * Scenario: at 320px, let the nested story's segmented rows wrap.
   * Expected: the reflow check accepts it, so its rejection of the shipped
   * nested pair is not a measuring fault.
   */
  test(
    "[BG-R01] A nested segmented row that wraps passes the reflow check",
    { tags: ["control"] },
    async ({ page, openButtonGroup }) => {
      await page.setViewportSize(narrowViewport);
      await openButtonGroup("nested");
      await page.addStyleTag({ content: wrapSegmentedRows });
      await expectButtonsFit(page);
    },
  );
});
