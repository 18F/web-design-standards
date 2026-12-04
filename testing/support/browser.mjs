import { afterAll, beforeAll, inject, test as base, expect } from "vitest";
import { chromium, firefox, webkit } from "playwright";
import {
  desktopContext,
  newIsolatedContext,
  openFixturePage,
} from "./isolation.mjs";

export { expect };
export const browserName = inject("browserName");

// One browser and fixture server per test file. Each test still gets a fresh
// context, so no focus, storage or route state crosses between tests.
//
// `readySelector` matches at least one element once the component rendered.
// `openFixture` names the test fixture that loads a variant, for example
// `openCheckbox`. `prerequisiteInputType` is the type of the native input the
// plain-HTML Tab prerequisite must reach. Optional `contextOptions` and
// `preparePage` pin state such as time zone and clock.
export function createBrowserTest({
  startFixtureServer,
  readySelector,
  openFixture,
  prerequisiteInputType = "text",
  contextOptions = {},
  preparePage = async () => {},
}) {
  let browser;
  let server;

  beforeAll(async () => {
    server = await startFixtureServer();
    browser = await { chromium, firefox, webkit }[browserName].launch();
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.setContent(
        `<button id="before">Before</button><input type="${prerequisiteInputType}" id="check"><button id="after">After</button>`,
      );
      for (const id of ["before", "check", "after"]) {
        await page.keyboard.press("Tab");
        expect(
          await page.evaluate(
            () => document.activeElement.id || document.activeElement.tagName,
          ),
          `${browserName} keyboard prerequisite: ordinary Tab must reach ${id} on plain HTML before component tests can run. This can fail with macOS WebKit keyboard-navigation preferences. Use the Linux CI runner; do not change the user's desktop settings.`,
        ).toBe(id);
      }
    } finally {
      await context.close();
    }
  });
  afterAll(async () => {
    try {
      await browser?.close();
    } finally {
      await server?.close();
    }
  });

  return base.extend({
    browserName,
    // Vitest requires destructuring to identify fixture dependencies.
    // eslint-disable-next-line no-empty-pattern
    page: async ({}, use) => {
      const context = await newIsolatedContext(browser, server.url, {
        ...desktopContext,
        ...contextOptions,
      });
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        await preparePage(page);
        await use(page);
      } finally {
        await context.close();
      }
    },
    [openFixture]: async ({ page }, use) => {
      await use(async (variant = "default", options = {}) => {
        await openFixturePage(page, server.url, { variant, ...options });
        expect(await page.locator(readySelector).count()).toBeGreaterThan(0);
      });
    },
  });
}
