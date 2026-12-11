import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-radio__input",
  openFixture: "openRadio",
  prerequisiteInputType: "radio",
});
