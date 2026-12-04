import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-date-picker__external-input",
  openFixture: "openDatePicker",
  contextOptions,
  preparePage,
});
