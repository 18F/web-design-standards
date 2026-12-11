import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectTabPaintsSliderRing,
  expectTrackAndThumbContrast,
} from "#components/usa-range-slider/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "range-slider",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, the unfocused track and
 * thumb edges contrast at least 3:1 with the page and the thumb with the
 * track, and Tab paints a focus ring around the slider.
 */
async function expectTrackThumbAndRingPainted(page) {
  await expectTrackAndThumbContrast(page);
  await expectTabPaintsSliderRing(page);
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test("[RS-W01] Track, thumb and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectTrackThumbAndRingPainted,
      );
    });
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test("[RS-W01] Track, thumb and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectTrackThumbAndRingPainted,
      );
    });
  });
});
