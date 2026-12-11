import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";

export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-collection",
  openFixture: "openCollection",
});
