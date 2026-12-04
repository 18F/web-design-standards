import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-accordion__button",
  openFixture: "openAccordion",
  prerequisiteInputType: "button",
});
