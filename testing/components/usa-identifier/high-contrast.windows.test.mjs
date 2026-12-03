import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-identifier/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectLinksUnderlined,
} from "#components/usa-identifier/assertions.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "identifier",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. At 1280px read the row of pixels
 * under each text link's label, then, at 1280px and at 320px, Tab through
 * both logos and all ten text links comparing screenshots before and after
 * each Tab.
 * Expected: every text link keeps its underline, and every logo and link
 * paints its focus ring color on all four sides of each line it spans.
 */
async function expectUnderlinesAndFocusVisible(page) {
  await expectLinksUnderlined(page, "multiple-logos");
  await expectFocusPaintedOnEveryLink(page, "multiple-logos");
}

describe("installed light palette", () => {
  describe("multiple-logos variant", () => {
    test("[ID-W01] Links stay underlined and keyboard focus stays visible on every logo and link", async () => {
      await withVariantInPalette(
        "light",
        "multiple-logos",
        expectUnderlinesAndFocusVisible,
      );
    });
  });
});
describe("installed dark palette", () => {
  describe("multiple-logos variant", () => {
    test("[ID-W01] Links stay underlined and keyboard focus stays visible on every logo and link", async () => {
      await withVariantInPalette(
        "dark",
        "multiple-logos",
        expectUnderlinesAndFocusVisible,
      );
    });
  });
});
