import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectEachLinkUnderlined,
  expectFocusPaintedOnEveryLink,
} from "#components/usa-summary-box/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "summary-box",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it, on links whose page the browser has
 * not visited. At 1280px and at 320px, Tab through all six links comparing
 * screenshots before and after each Tab, then at 1280px screenshot each link
 * idle and hovered.
 * Expected: every link paints its focus ring color around its label, on each
 * line of the link that wraps, and an underline runs across each label.
 */
async function expectFocusAndUnderlinesVisible(page) {
  await expectFocusPaintedOnEveryLink(page);
  await expectEachLinkUnderlined(page);
}

describe("installed light palette", () => {
  describe("linked configuration", () => {
    test("[SB-W01] Keyboard focus stays visible and every link stays underlined", async () => {
      await withVariantInPalette(
        "light",
        "linked",
        expectFocusAndUnderlinesVisible,
      );
    });
  });
});
describe("installed dark palette", () => {
  describe("linked configuration", () => {
    test("[SB-W01] Keyboard focus stays visible and every link stays underlined", async () => {
      await withVariantInPalette(
        "dark",
        "linked",
        expectFocusAndUnderlinesVisible,
      );
    });
  });
});
