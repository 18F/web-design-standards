import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-button/fixture.mjs";
import { records } from "#components/usa-button/activation.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  expectButtonsFit,
  focusableLabels,
} from "#components/usa-button/assertions.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedButton,
} from "#components/usa-button/zoom.mjs";
import { focusedText } from "#support/text.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Tab from the sentinel through every focusable button, checking the layout
 * at each stop, Shift+Tab back to the first one and press Enter. Enter on a
 * native button or a link dispatches a click, which the consumer records.
 */
async function expectKeyboardUseKeepsButtonsFit(page) {
  const labels = await focusableLabels(page);
  expect(labels.length).toBeGreaterThan(0);
  await page.locator("#before-button").focus();
  for (const label of labels) {
    await page.keyboard.press("Tab");
    expect(await focusedText(page)).toBe(label);
    await expectButtonsFit(page);
  }
  await page.keyboard.press("Tab");
  expect(await isFocused(page.locator("#after-button"))).toBe(true);
  for (const label of [...labels].reverse()) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusedText(page)).toBe(label);
  }
  await page.keyboard.press("Enter");
  expect(await records.clicks(page)).toEqual([labels[0]]);
}

/**
 * Color-only variants (secondary, the accents, base and outline) share the
 * default geometry, so only the variants that change size, content or
 * element run here: big, icon, unstyled and the links, plus outline inverse
 * for its dark container.
 * Scenario: fresh-profile Chromium tab zoom at each factor in turn.
 * Expected: every label is painted, unclipped and not overlapping without
 * horizontal scrolling, Tab reaches every focusable button with the layout
 * intact, and Enter activates.
 */
async function expectUsableAtEachZoom(variant, factors) {
  for (const factor of factors) {
    const browser = await openZoomedButton(server.url, { variant, factor });
    try {
      const { page } = browser;
      await expectActualZoom(browser, factor);
      await expectButtonsFit(page);
      await expectKeyboardUseKeepsButtonsFit(page);
      await expectZoomUnchanged(browser, factor);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await browser.close();
    }
  }
}

describe("default variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("big variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("big", resizeFactors);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("big", [4]);
  });
});

describe("icon variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("icon", [2]);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("icon", [4]);
  });
});

describe("unstyled variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("unstyled", [2]);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("unstyled", [4]);
  });
});

describe("links variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("links", resizeFactors);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("links", [4]);
  });
});

describe("outline-inverse variant", () => {
  test("[BT-Z01] Labels fit and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("outline-inverse", [2]);
  });

  test("[BT-Z02] Labels fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("outline-inverse", [4]);
  });
});
