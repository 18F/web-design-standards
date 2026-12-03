import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-icon/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-icon",
  openFixture: "openIcon",
});
