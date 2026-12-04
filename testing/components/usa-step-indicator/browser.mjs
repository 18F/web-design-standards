import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-step-indicator/fixture.mjs";

export { expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-step-indicator",
  openFixture: "openStepIndicator",
});
