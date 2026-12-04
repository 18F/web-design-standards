import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-icon-list/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-icon-list",
  openFixture: "openIconList",
});
