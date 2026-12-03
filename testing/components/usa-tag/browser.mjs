import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-tag/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-tag",
  openFixture: "openTag",
});
