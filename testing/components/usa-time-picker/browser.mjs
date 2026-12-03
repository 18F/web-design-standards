import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-time-picker/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-combo-box__input",
  openFixture: "openTimePicker",
});
