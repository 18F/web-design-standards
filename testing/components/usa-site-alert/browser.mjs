import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";

export { expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-site-alert",
  openFixture: "openSiteAlert",
});
