import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-form/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: "#form-example :is(form, main)",
  openFixture: "openForm",
});
