import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-range__wrapper",
  openFixture: "openRangeSlider",
  prerequisiteInputType: "range",
});
