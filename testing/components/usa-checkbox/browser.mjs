import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-checkbox__input",
  openFixture: "openCheckbox",
  prerequisiteInputType: "checkbox",
});
