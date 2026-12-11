import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectMessageFits,
  lengthenMessage,
} from "#components/usa-site-alert/fit.mjs";

/**
 * Scenario: at 320px, lengthen the heading and every block of the message to
 * several lines.
 * Expected: every block wraps inside the viewport without clipping or
 * overlap, the status icon stays clear of the text, and nothing scrolls
 * horizontally.
 */
async function expectLongMessageReflows(page, variant) {
  await page.setViewportSize(narrowViewport);
  await lengthenMessage(page);
  await expectMessageFits(page, variant);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the site alert at 1280px and, with a long message, at
 * 320px.
 * Expected: the text stays inside its blocks without clipping or overlap,
 * clear of the status icon, in both layouts.
 */
async function expectTextSpacingKeepsMessageReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss("body") });
  await expectMessageFits(page, variant);
  await expectLongMessageReflows(page, variant);
}

describe("default variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectLongMessageReflows(page, "default");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectTextSpacingKeepsMessageReadable(page, "default");
  });
});

describe("info variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectLongMessageReflows(page, "info");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectTextSpacingKeepsMessageReadable(page, "info");
  });
});

describe("emergency variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectLongMessageReflows(page, "emergency");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectTextSpacingKeepsMessageReadable(page, "emergency");
  });
});

describe("emergency-list variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectLongMessageReflows(page, "emergency-list");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectTextSpacingKeepsMessageReadable(page, "emergency-list");
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectLongMessageReflows(page, "emergency-no-header");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectTextSpacingKeepsMessageReadable(page, "emergency-no-header");
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectLongMessageReflows(page, "emergency-no-icon");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectTextSpacingKeepsMessageReadable(page, "emergency-no-icon");
  });
});

describe("emergency-slim variant", () => {
  test("[SA-R01] A long message wraps inside the viewport at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectLongMessageReflows(page, "emergency-slim");
  });

  test("[SA-R02] Text spacing keeps the message readable at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectTextSpacingKeepsMessageReadable(page, "emergency-slim");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: keep the message list items on one line, then run the reflow
   * check.
   * Expected: the check rejects text outside the viewport.
   */
  test("[SA-R01] A message that cannot wrap fails the reflow check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.addStyleTag({
      content: ".usa-site-alert li { white-space: nowrap !important; }",
    });
    await expect(
      expectLongMessageReflows(page, "emergency-list"),
    ).rejects.toThrow("outside the viewport");
  });

  /**
   * Scenario: remove the margin that keeps the message beside the icon, then
   * run the reflow check.
   * Expected: the check rejects the text under the icon.
   */
  test("[SA-R01] A message drawn under the icon fails the reflow check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await page.addStyleTag({
      content:
        ".usa-site-alert .usa-alert__body > * { margin-left: 0 !important; }",
    });
    await expect(
      expectLongMessageReflows(page, "emergency-slim"),
    ).rejects.toThrow('Site alert 1 status icon overlaps "');
  });

  /**
   * Scenario: fix the paragraph at its unspaced height with hidden overflow,
   * then run the text spacing check.
   * Expected: the check rejects text the paragraph clips.
   */
  test("[SA-R02] A paragraph of fixed height fails the text spacing check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await page.addStyleTag({
      content:
        ".usa-site-alert .usa-alert__text { height: 25px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsMessageReadable(page, "emergency"),
    ).rejects.toThrow("Text is clipped by P");
  });
});
