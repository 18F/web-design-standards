import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectLinksUnderlined,
} from "#components/usa-collection/assertions.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "collection",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. At 1280px and at 320px, read the
 * pixels under each title link, then Tab through the three title links
 * comparing screenshots before and after each Tab.
 * Expected: every title link keeps an unbroken underline, and every title
 * link paints its focus ring color on all four sides.
 */
async function expectUnderlinesAndFocusVisible(page) {
  await expectLinksUnderlined(page, "default", { hovered: false });
  await expectFocusPaintedOnEveryLink(page, "default");
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test("[CL-W01] Title links stay underlined and keyboard focus stays visible on every title link", async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectUnderlinesAndFocusVisible,
      );
    });
  });
});
describe("installed dark palette", () => {
  describe("default variant", () => {
    test("[CL-W01] Title links stay underlined and keyboard focus stays visible on every title link", async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectUnderlinesAndFocusVisible,
      );
    });
  });
});
