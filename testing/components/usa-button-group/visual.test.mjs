import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectCurrentSegmentDiffersInLightness,
  expectDisabledButtonsDifferInLightness,
  expectFocusRingContrastOnEachButton,
  expectFocusRingOnEachFocusableButton,
  expectOutlineStrokeInEachState,
  expectTextContrastInEachState,
} from "#components/usa-button-group/assertions.mjs";

/**
 * Inject `css` into every page the test opens from now on, for checks that
 * compare two stories.
 */
const styleEveryPage = (page, css) =>
  page.addInitScript((content) => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = content;
      document.head.append(style);
    });
  }, css);

describe("default variant", () => {
  /**
   * Scenario: Tab from the control before the group onto each focusable
   * button.
   * Expected: the button gains a painted focus ring in its ring color.
   */
  test("[BG-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectFocusRingOnEachFocusableButton(page);
  });

  /**
   * Scenario: at 320px, where the group stacks Back above Continue, Tab onto
   * each button.
   * Expected: every edge of each ring is painted, including the part that
   * reaches toward the other button.
   */
  test("[BG-V01] Keyboard focus paints a complete ring on each stacked button at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("default");
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
  });

  test("[BG-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectTextContrastInEachState(page);
  });

  test("[BG-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectFocusRingContrastOnEachButton(page);
  });
});

describe("segmented variant", () => {
  /**
   * Scenario: Tab onto each segment, whose neighbors overlap it by the
   * shared stroke and draw separators. Neighbors cover two edges of a middle
   * segment's ring, so only the complete check applies.
   * Expected: the focused segment is drawn above its neighbors and their
   * separators, so every edge of its ring is painted.
   */
  test("[BG-V01] Keyboard focus paints a complete ring over the neighboring segments", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
  });

  test("[BG-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectTextContrastInEachState(page);
  });

  test("[BG-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectFocusRingContrastOnEachButton(page);
  });

  /**
   * Scenario: in the first segmented group, compare the filled Map button
   * with the outline Hybrid and Satellite buttons.
   * Expected: Map's label or fill differs from each by at least 3:1 in
   * lightness, so the current segment does not rest on hue alone.
   */
  test("[BG-V05] The filled current segment differs from the others in lightness", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectCurrentSegmentDiffersInLightness(page);
  });
});

describe("text-wrapping variant", () => {
  /**
   * Scenario: Tab onto Back, the long Continue button and each segment of the
   * wrapping segmented group, whose neighbors overlap it by the shared stroke.
   * Neighbors cover two edges of the middle segment's ring, so only the
   * complete check applies.
   * Expected: every edge of each focused button's ring is painted, above the
   * neighboring segments.
   */
  test("[BG-V01] Keyboard focus paints a complete ring on each focusable button", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
  });

  test("[BG-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectTextContrastInEachState(page);
  });

  test("[BG-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectFocusRingContrastOnEachButton(page);
  });
});

describe("nested variant", () => {
  test("[BG-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectFocusRingOnEachFocusableButton(page);
  });

  /**
   * Scenario: Tab onto each button of the nested default and segmented
   * groups, where the inner group's buttons meet the outer group's.
   * Expected: no neighbor paints over any edge of the focused button's ring.
   */
  test("[BG-V01] Keyboard focus paints a complete ring on each nested button", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
  });

  test("[BG-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectTextContrastInEachState(page);
  });

  test("[BG-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectFocusRingContrastOnEachButton(page);
  });
});

describe("disabled configuration", () => {
  /**
   * Scenario: compare the disabled Continue button with the enabled one in
   * the default story.
   * Expected: its label or fill differs by at least 3:1 in lightness.
   */
  test("[BG-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButtonGroup,
  }) => {
    await expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
      variant: "disabled",
      enabledVariant: "default",
    });
  });
});

describe("aria-disabled configuration", () => {
  test("[BG-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("aria-disabled");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BG-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButtonGroup,
  }) => {
    await expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
      variant: "aria-disabled",
      enabledVariant: "default",
    });
  });
});

describe("segmented-disabled configuration", () => {
  /**
   * Scenario: compare each disabled segment with the same segment, enabled,
   * in the segmented story.
   * Expected: its label or body differs by at least 3:1 in lightness, so the
   * unavailable state does not rest on hue alone.
   */
  test(
    "[BG-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButtonGroup }) => {
      await expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
        variant: "segmented-disabled",
        enabledVariant: "segmented",
      });
    },
  );
});

describe("segmented-aria-disabled configuration", () => {
  /**
   * Scenario: Tab onto each aria-disabled segment.
   * Expected: the focused segment is drawn above its neighbors and their
   * separators, so every edge of its ring is painted.
   */
  test("[BG-V01] Keyboard focus paints a complete ring over the neighboring segments", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-aria-disabled");
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
  });

  test("[BG-V04] Focus rings have at least 3:1 contrast against their gap and the page beyond them", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented-aria-disabled");
    await expectFocusRingContrastOnEachButton(page);
  });

  /**
   * Scenario: compare each aria-disabled segment with the same segment,
   * enabled, in the segmented story.
   * Expected: its label or body differs by at least 3:1 in lightness, so the
   * unavailable state does not rest on hue alone.
   */
  test(
    "[BG-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButtonGroup }) => {
      await expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
        variant: "segmented-aria-disabled",
        enabledVariant: "segmented",
      });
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
   * Scenario: the default story's buttons lose their focus outline.
   * Expected: the focus ring check rejects the first focused button.
   */
  test("[BG-V01] A button without a focus ring fails the focus ring check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content: ".usa-button:focus { outline: none !important; }",
    });
    await expect(expectFocusRingOnEachFocusableButton(page)).rejects.toThrow(
      /Back in group 1 focus ring (width|style)/,
    );
  });

  /**
   * Scenario: a focused segment loses the z-index that lifts it above its
   * neighbors.
   * Expected: the complete ring check rejects Map in the first group of
   * filled segments, whose right ring edge Hybrid, painted after it, covers.
   */
  test("[BG-V01] A focused segment drawn under its neighbor fails the complete ring check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page.addStyleTag({
      content:
        ".usa-button-group--segmented .usa-button:focus { z-index: auto !important; }",
    });
    await expect(
      expectFocusRingOnEachFocusableButton(page, { complete: true }),
    ).rejects.toThrow(
      /Map in group 2 right edge of the focus ring must be painted/,
    );
  });

  /**
   * Scenario: the default story's labels are painted dark blue on the blue
   * fill.
   * Expected: the text contrast check rejects the idle Continue label.
   */
  test("[BG-V02] A dark label on the blue fill fails the text contrast check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content: ".usa-button { color: rgb(26, 68, 128) !important; }",
    });
    await expect(expectTextContrastInEachState(page)).rejects.toThrow(
      /"Continue" \(idle in group 1\) must contrast/,
    );
  });

  /**
   * Scenario: the default story's outline stroke is painted pale gray.
   * Expected: the stroke contrast check rejects the idle Back stroke.
   */
  test("[BG-V03] A pale outline stroke fails the stroke contrast check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content:
        ".usa-button--outline { box-shadow: inset 0 0 0 2px rgb(220, 224, 228) !important; }",
    });
    await expect(expectOutlineStrokeInEachState(page)).rejects.toThrow(
      /Back in group 1 idle \w+ boundary/,
    );
  });

  /**
   * Scenario: the segmented story's focus ring is painted near white.
   * Expected: the ring contrast check rejects the Map focus ring.
   */
  test("[BG-V04] A near-white focus ring fails the ring contrast check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page.addStyleTag({
      content:
        ".usa-button:focus { outline-color: rgb(250, 250, 250) !important; }",
    });
    await expect(expectFocusRingContrastOnEachButton(page)).rejects.toThrow(
      /Map in group 1 \w+ focus ring/,
    );
  });

  /**
   * Scenario: the first segmented group's Map button is painted like the
   * outline buttons beside it, with no fill and a blue label.
   * Expected: the current segment check rejects Map against Hybrid.
   */
  test("[BG-V05] A current segment painted like the others fails the current segment check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await page.addStyleTag({
      content:
        ".usa-button-group--segmented .usa-button:not(.usa-button--outline) { background-color: transparent !important; color: rgb(0, 94, 162) !important; }",
    });
    await expect(expectCurrentSegmentDiffersInLightness(page)).rejects.toThrow(
      /Map in group 1 and Hybrid must differ in lightness/,
    );
  });

  /**
   * Scenario: the disabled Continue button gets a red fill and white label,
   * a change of hue with little change in lightness.
   * Expected: the lightness check rejects the disabled Continue button.
   */
  test("[BG-V06] A disabled button that changes only hue fails the lightness check", async ({
    page,
    openButtonGroup,
  }) => {
    await styleEveryPage(
      page,
      ".usa-button:disabled { background-color: rgb(190, 0, 0) !important; color: white !important; }",
    );
    await expect(
      expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
        variant: "disabled",
        enabledVariant: "default",
      }),
    ).rejects.toThrow(
      /Continue in group 1, unavailable and enabled, must differ in lightness/,
    );
  });
});

describe("positive controls", () => {
  /**
   * Scenario: disabled and aria-disabled segments get a black body, with no
   * stroke, and a white label.
   * Expected: the lightness check accepts them against every enabled style,
   * so its rejection of the shipped colors is not a measuring fault.
   */
  test(
    "[BG-V06] A disabled segment with a black body and white label passes the lightness check",
    { tags: ["control"] },
    async ({ page, openButtonGroup }) => {
      await styleEveryPage(
        page,
        '.usa-button:disabled, .usa-button[aria-disabled="true"] { background-color: rgb(0, 0, 0) !important; box-shadow: none !important; color: rgb(255, 255, 255) !important; }',
      );
      await expectDisabledButtonsDifferInLightness(page, openButtonGroup, {
        variant: "segmented-aria-disabled",
        enabledVariant: "segmented",
      });
    },
  );
});
