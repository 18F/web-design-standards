import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import {
  expectDisabledLightnessDifference,
  expectEachTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  expectSliderRingContrast,
  expectTabPaintsSliderRing,
  expectTrackAndThumbContrast,
  sliderSurfaces,
} from "#components/usa-range-slider/paint.mjs";
import {
  sliderLocator,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

/** The label, the hint and the painted readout. */
const sliderText = (page) =>
  page.locator(".usa-label, .usa-hint, .usa-range__value");

async function expectSliderTextContrast(page) {
  await expectEachTextContrast(sliderText(page), { minimumCount: 3 });
}

/**
 * A disabled slider must differ from an enabled one by at least 3:1 in
 * lightness in its track fill, its track border or its thumb fill, measured
 * with relative luminance, which ignores hue.
 */
async function expectDisabledSliderDiffersInLightness(page, openRangeSlider) {
  await openRangeSlider();
  const enabled = await sliderSurfaces(page);
  await openRangeSlider("disabled");
  expect(await sliderLocator(page).isDisabled()).toBe(true);
  const disabled = await sliderSurfaces(page);
  expectDisabledLightnessDifference(enabled, disabled, {
    description: "Disabled and enabled sliders",
  });
}

/**
 * In the consumer sticky header example, Tab brings the slider into view
 * below the header.
 */
async function expectFocusedSliderClearOfStickyHeader(page) {
  await tabToSlider(page);
  await expectClearOfStickyHeader(sliderLocator(page));
}

/**
 * A focus ring in the page background color leaves no visible pixels.
 * `forced-color-adjust` keeps that color under forced colors.
 */
const invisibleRing = `
  .usa-range { forced-color-adjust: none !important; }
  .usa-range:focus { outline-color: rgb(255, 255, 255) !important; }
`;

/**
 * A track whose fill and border are both pale gray is still painted, so the
 * track is found, but its edge contrasts less than 3:1 with the white page.
 */
const paleTrack = `
  .usa-range::-webkit-slider-runnable-track { background-color: rgb(240, 240, 240) !important; border-color: rgb(225, 225, 225) !important; }
  .usa-range::-moz-range-track { background-color: rgb(240, 240, 240) !important; border-color: rgb(225, 225, 225) !important; }
`;

/**
 * A thumb whose shadow is pale gray is still painted above the track, but its
 * edge contrasts less than 3:1 with the page and the track fill.
 */
const paleThumb = `
  .usa-range::-webkit-slider-thumb { box-shadow: 0 0 0 2px rgb(225, 225, 225) !important; }
  .usa-range::-moz-range-thumb { box-shadow: 0 0 0 2px rgb(225, 225, 225) !important; }
`;

describe("default variant", () => {
  test("[RS-V01] Keyboard focus paints a ring around the slider", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectTabPaintsSliderRing(page);
  });

  /**
   * Scenario: the focused slider's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[RS-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({
        content: ".usa-range:focus { outline-color: transparent !important; }",
      });
      await expect(expectTabPaintsSliderRing(page)).rejects.toThrow(
        "Focus ring must differ from its surroundings",
      );
    },
  );

  test("[RS-V02] The focus ring has at least 3:1 contrast with adjacent colors", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectSliderRingContrast(page);
  });

  /**
   * Scenario: the focus ring is colored rgb(200, 200, 200).
   * Expected: the ring contrast check rejects the pale ring against the white
   * page.
   */
  test(
    "[RS-V02] A pale focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({
        content:
          ".usa-range:focus { outline-color: rgb(200, 200, 200) !important; }",
      });
      await expect(expectSliderRingContrast(page)).rejects.toThrow(
        /must contrast at least 3:1 with adjacent rgb\(255, 255, 255\)/,
      );
    },
  );

  test("[RS-V03] The label, hint and painted value have at least 4.5:1 contrast", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectSliderTextContrast(page);
  });

  /**
   * Scenario: the painted value is colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the painted value.
   */
  test(
    "[RS-V03] A light gray painted value fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({
        content: ".usa-range__value { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectSliderTextContrast(page)).rejects.toThrow(
        /"20" must contrast at least 4.5:1/,
      );
    },
  );

  test("[RS-V04] The track and thumb edges have at least 3:1 contrast with adjacent colors", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectTrackAndThumbContrast(page);
  });

  /**
   * Scenario: the track fill and border are pale gray.
   * Expected: the boundary check rejects the track edge.
   */
  test(
    "[RS-V04] A pale track fails the boundary contrast check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({ content: paleTrack });
      await expect(expectTrackAndThumbContrast(page)).rejects.toThrow(
        /edge of the boundary must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: the thumb's dark shadow is pale gray.
   * Expected: the boundary check rejects the pale thumb edge.
   */
  test(
    "[RS-V04] A thumb with a pale edge fails the boundary contrast check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({ content: paleThumb });
      await expect(expectTrackAndThumbContrast(page)).rejects.toThrow(
        /edge of the boundary must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: emulate forced colors, read the track and thumb edges, then Tab
   * to the slider.
   * Expected: the track and thumb edges contrast at least 3:1 with the page
   * and keyboard focus paints a ring.
   */
  test(
    "[RS-V06] Forced colors paint the track, thumb and focus ring",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openRangeSlider }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openRangeSlider();
      await expectForcedColorsApplied(page);
      await expectTrackAndThumbContrast(page);
      await expectTabPaintsSliderRing(page);
    },
  );

  /**
   * Scenario: emulate forced colors and keep the slider's focus ring in the
   * page background color with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[RS-V06] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openRangeSlider }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openRangeSlider();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsSliderRing(page)).rejects.toThrow(
        "Focus ring must differ from its surroundings",
      );
    },
  );
});

describe("disabled variant", () => {
  /**
   * Scenario: read the track fill, track border and thumb fill in the default
   * story, then in the disabled story.
   * Expected: one of them differs from the enabled color by at least 3:1 in
   * lightness, so the unavailable state does not rest on a slight shift in
   * gray.
   */
  test(
    "[RS-V05] A disabled slider differs from an enabled one by at least 3:1 in lightness",
    { tags: ["RS-DISABLED-COLOR-ONLY"] },
    async ({ page, openRangeSlider }) => {
      await expectDisabledSliderDiffersInLightness(page, openRangeSlider);
    },
  );

  /**
   * Scenario: the disabled track and thumb get the enabled base-lightest
   * fill.
   * Expected: the lightness check rejects the disabled slider.
   */
  test(
    "[RS-V05] A disabled slider styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = [
            "-webkit-slider-runnable-track",
            "-webkit-slider-thumb",
            "-moz-range-track",
            "-moz-range-thumb",
          ]
            .map(
              (part) =>
                `.usa-range:disabled::${part} { background-color: rgb(240, 240, 240) !important; }`,
            )
            .join("\n");
          document.head.append(style);
        });
      });
      await expect(
        expectDisabledSliderDiffersInLightness(page, openRangeSlider),
      ).rejects.toThrow(
        "Disabled and enabled sliders must differ in lightness",
      );
    },
  );
});

describe("aria-disabled variant", () => {
  test("[RS-V07] Keyboard focus paints a ring around the aria-disabled slider", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("aria-disabled");
    await expectTabPaintsSliderRing(page);
  });

  /**
   * Scenario: the aria-disabled slider's focus ring is painted in the page
   * background color.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[RS-V07] A background-colored ring on an aria-disabled slider fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsSliderRing(page)).rejects.toThrow(
        "Focus ring must differ from its surroundings",
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[RS-V08] The focused slider stays visible below the sticky header", async ({
    page,
    openRangeSlider,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openRangeSlider("default", { layout: "sticky" });
    await expectFocusedSliderClearOfStickyHeader(page);
  });

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the slider below it.
   * Expected: the sticky header check rejects the covered slider.
   */
  test(
    "[RS-V08] A header tall enough to cover the slider fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await page.setViewportSize(stickyViewport);
      await openRangeSlider("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(
        expectFocusedSliderClearOfStickyHeader(page),
      ).rejects.toThrow(
        "usa-range must be visible and not covered by the sticky header",
      );
    },
  );
});
