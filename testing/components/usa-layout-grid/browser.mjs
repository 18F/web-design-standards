import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-layout-grid/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".grid-row",
  openFixture: "openLayoutGrid",
});
