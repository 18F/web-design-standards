// Proves the touch lane's Chromium switch repeats the --disable-features list
// of the installed Playwright. Chromium keeps only the last copy of the
// switch, so a feature a newer Playwright adds to its list would come back on.
import { createRequire } from "node:module";
import { expect, test } from "vitest";
import { listedPlaywrightVersion } from "./touch.mjs";

const { version } = createRequire(import.meta.url)("playwright/package.json");

test("lists the --disable-features of the installed Playwright version", () => {
  // On a new version, compare disabledFeatures in its chromiumSwitches.ts
  // with chromiumDisabledFeatures in touch.mjs, then update both.
  expect(version, "Installed Playwright version").toBe(listedPlaywrightVersion);
});
