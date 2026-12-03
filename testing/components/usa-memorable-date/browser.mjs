import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-memorable-date",
  openFixture: "openMemorableDate",
});
