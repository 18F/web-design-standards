import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-search",
  openFixture: "openSearch",
  prerequisiteInputType: "search",
});
