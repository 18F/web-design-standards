import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-in-page-nav-container",
  openFixture: "openInPageNavigation",
});
