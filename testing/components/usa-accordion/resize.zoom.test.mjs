import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { zoomedCapture } from "#support/pixels.mjs";
import {
  expectFocusedControl,
  expectOpenPanels,
  panelIds,
} from "#components/usa-accordion/assertions.mjs";
import {
  expectAccordionFits,
  expectIconsClearOfText,
} from "#components/usa-accordion/fit.mjs";
import {
  expectActualZoom,
  openZoomedAccordion,
} from "#components/usa-accordion/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/** Tab to the second button, open it with Enter and close it with Space. */
async function expectKeyboardTogglesSecondPanel(page, prefix) {
  await page.locator("#before-accordion").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedControl(page, panelIds(prefix)[1]);
  await page.keyboard.press("Enter");
  await expectOpenPanels(page, [1]);
  await expectAccordionFits(page);
  await page.keyboard.press("Space");
  await expectOpenPanels(page, []);
  await expectFocusedControl(page, panelIds(prefix)[1]);
}

/**
 * Scenario: fresh-profile Chromium tab zoom at 200%.
 * Expected: titles and the open panel fit without clipping or horizontal
 * scrolling, and the keyboard opens and closes a panel.
 */
async function expectUsableAtDoubleZoom(variant, prefix = "") {
  const browser = await openZoomedAccordion(server.url, { variant, factor: 2 });
  try {
    const { page } = browser;
    await expectActualZoom(browser, 2);
    await expectAccordionFits(page);
    await expectKeyboardTogglesSecondPanel(page, prefix);
  } finally {
    await browser.close();
  }
}

/**
 * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
 * Expected: titles wrap clear of the icon, the open panel fits, nothing needs
 * horizontal scrolling and the keyboard opens and closes a panel.
 */
async function expectReflowAtQuadrupleZoom(variant, prefix = "") {
  const browser = await openZoomedAccordion(server.url, { variant, factor: 4 });
  try {
    const { page } = browser;
    await expectActualZoom(browser, 4);
    await expectAccordionFits(page);
    await expectIconsClearOfText(page, { screenshot: zoomedCapture });
    await expectKeyboardTogglesSecondPanel(page, prefix);
  } finally {
    await browser.close();
  }
}

describe("default variant", () => {
  test("[AC-Z01] Titles and panels fit and the keyboard toggles at 200% zoom", async () => {
    await expectUsableAtDoubleZoom("default");
  });

  test("[AC-Z02] Titles and panels fit and the keyboard toggles at 400% zoom", async () => {
    await expectReflowAtQuadrupleZoom("default");
  });
});

describe("bordered variant", () => {
  test("[AC-Z01] Titles and panels fit and the keyboard toggles at 200% zoom", async () => {
    await expectUsableAtDoubleZoom("bordered", "b-");
  });
});

describe("icon-end variant", () => {
  test("[AC-Z01] Titles and panels fit and the keyboard toggles at 200% zoom", async () => {
    await expectUsableAtDoubleZoom("icon-end");
  });

  test("[AC-Z02] Titles and panels fit and the keyboard toggles at 400% zoom", async () => {
    await expectReflowAtQuadrupleZoom("icon-end");
  });
});

describe("consumer long title example", () => {
  test("[AC-Z02] Titles and panels fit and the keyboard toggles at 400% zoom", async () => {
    await expectReflowAtQuadrupleZoom("long-title");
  });

  /**
   * Scenario: at 400% zoom, remove the start padding that holds the icon.
   * Expected: the fit check rejects title text over the icon.
   */
  test(
    "[AC-Z02] A title running under the icon at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      const browser = await openZoomedAccordion(server.url, {
        variant: "long-title",
        factor: 4,
      });
      try {
        const { page } = browser;
        await expectActualZoom(browser, 4);
        await page.addStyleTag({
          content:
            ".usa-accordion__button { padding-inline-start: 0 !important; }",
        });
        await expect(
          expectIconsClearOfText(page, { screenshot: zoomedCapture }),
        ).rejects.toThrow(/must not overlap its icon/);
      } finally {
        await browser.close();
      }
    },
  );
});

describe("consumer long title icon-end example", () => {
  test("[AC-Z02] Titles and panels fit and the keyboard toggles at 400% zoom", async () => {
    await expectReflowAtQuadrupleZoom("long-title-end");
  });
});
