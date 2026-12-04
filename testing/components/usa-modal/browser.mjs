import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: "[data-open-modal]",
  openFixture: "openModal",
});
