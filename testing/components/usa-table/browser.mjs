import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";

export { expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-table",
  openFixture: "openTable",
  prerequisiteInputType: "button",
});
