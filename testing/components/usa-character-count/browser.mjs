import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-character-count__field",
  openFixture: "openCharacterCount",
});
