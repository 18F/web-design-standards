import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-typography/fixture.mjs";

export { expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: "#typography-example p",
  openFixture: "openTypography",
});
