import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-summary-box",
  openFixture: "openSummaryBox",
});
