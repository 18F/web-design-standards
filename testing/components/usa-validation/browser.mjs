import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: "[data-validation-element]",
  openFixture: "openValidation",
});
