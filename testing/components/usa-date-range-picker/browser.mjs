import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector:
    ".usa-date-range-picker__range-end .usa-date-picker__external-input",
  openFixture: "openDateRangePicker",
  contextOptions,
  preparePage,
});
