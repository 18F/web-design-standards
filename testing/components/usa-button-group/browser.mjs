import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";

export { expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-button-group",
  openFixture: "openButtonGroup",
  prerequisiteInputType: "button",
});
