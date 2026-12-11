import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-language-selector/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-language-container",
  openFixture: "openLanguageSelector",
  prerequisiteInputType: "button",
});
