import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-tooltip__body",
  openFixture: "openTooltip",
  prerequisiteInputType: "button",
});
