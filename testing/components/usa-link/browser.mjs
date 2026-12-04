import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-link",
  openFixture: "openLink",
});
