import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-banner/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-banner__button",
  openFixture: "openBanner",
  prerequisiteInputType: "button",
});
