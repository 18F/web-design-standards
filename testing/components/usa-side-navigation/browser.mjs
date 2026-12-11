import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-sidenav",
  openFixture: "openSideNavigation",
});
