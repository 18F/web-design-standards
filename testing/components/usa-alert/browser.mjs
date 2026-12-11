import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-alert/fixture.mjs";

export { expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-alert, #alert-form",
  openFixture: "openAlert",
  prerequisiteInputType: "button",
});
