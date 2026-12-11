import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-input-prefix-suffix/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-input-group",
  openFixture: "openInputPrefixSuffix",
});
