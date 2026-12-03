import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-footer/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-footer",
  openFixture: "openFooter",
  prerequisiteInputType: "email",
});
