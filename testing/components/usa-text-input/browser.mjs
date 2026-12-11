import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-text-input/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-input, .usa-textarea",
  openFixture: "openTextInput",
});
