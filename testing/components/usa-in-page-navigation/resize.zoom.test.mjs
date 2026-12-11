import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { focusedDescription, isFocused } from "#support/focus.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectNavigationFits,
  expectSectionsFit,
} from "#components/usa-in-page-navigation/fit.mjs";
import {
  aside,
  jumpWithEnter,
  navLinks,
} from "#components/usa-in-page-navigation/navigation.mjs";
import {
  expectActualZoom,
  openZoomedInPageNavigation,
} from "#components/usa-in-page-navigation/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/** Runs one row of a table and names the row in any failure. */
async function forRow(label, check) {
  try {
    await check();
  } catch (error) {
    error.message = `${label}: ${error.message}`;
    throw error;
  }
}

/**
 * Opens a variant in a fresh browser profile at `factor` actual tab zoom, runs
 * `check` with zoom confirmed before and after, and closes the profile.
 */
async function withZoomedNavigation(variant, factor, check) {
  const zoomed = await openZoomedInPageNavigation(server.url, {
    variant,
    factor,
  });
  try {
    await expectActualZoom(zoomed, factor);
    await check(zoomed.page, variant);
    await expectActualZoom(zoomed, factor);
  } finally {
    await zoomed.close();
  }
}

/** Runs `withZoomedNavigation` at each factor and names the factor on failure. */
async function forEachZoom(variant, factors, check) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedNavigation(variant, factor, check),
    );
}

/**
 * Scenario: at the zoom level, check the navigation, then Tab to the fourth
 * link and press Enter.
 * Expected: the navigation is shown, its title and links fit without
 * clipping, overlap or horizontal scrolling, Enter moves focus to a section
 * heading in view, and the pinned navigation then shows every link in the
 * viewport with nothing covering it.
 */
async function expectNavigationUsable(page, variant) {
  expect(await aside(page).isVisible(), "The navigation must be shown").toBe(
    true,
  );
  await expectNavigationFits(page, variant);
  const { section } = await jumpWithEnter(page, 3);
  expect(
    await isFocused(section),
    `Enter must move focus to the section heading, not ${await focusedDescription(page)}`,
  ).toBe(true);
  await expectInViewAndUncovered(section);
  for (const link of await navLinks(page).all())
    await expectInViewAndUncovered(link);
}

describe("default variant", () => {
  test("[IP-Z01] Links fit and Enter jumps to a section from 125% to 200% zoom", async () => {
    await forEachZoom("default", resizeFactors, expectNavigationUsable);
  });

  test("[IP-Z02] Every section heading fits without horizontal scrolling at 400% zoom", async () => {
    await forEachZoom("default", [4], expectSectionsFit);
  });
});

describe("nested headers variant", () => {
  test("[IP-Z01] Links fit and Enter jumps to a section from 125% to 200% zoom", async () => {
    await forEachZoom("nested-headers", resizeFactors, expectNavigationUsable);
  });

  test("[IP-Z02] Every section heading fits without horizontal scrolling at 400% zoom", async () => {
    await forEachZoom("nested-headers", [4], expectSectionsFit);
  });
});
