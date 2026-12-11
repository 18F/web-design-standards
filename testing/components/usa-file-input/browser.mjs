import { createBrowserTest } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import { preparePage } from "#components/usa-file-input/files.mjs";

export { browserName, expect } from "#support/browser.mjs";
export const test = createBrowserTest({
  startFixtureServer,
  readySelector: ".usa-file-input[data-enhanced]",
  openFixture: "openFileInput",
  prerequisiteInputType: "file",
  preparePage,
});
