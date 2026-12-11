import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectAlertTextFits,
  lengthenText,
} from "#components/usa-alert/fit.mjs";

/**
 * Scenario: at 320px, lengthen the heading and the text to several lines and
 * add an email address to the text.
 * Expected: the heading, text and list wrap inside the viewport without
 * clipping or overlap, the type icon overlaps no text, and nothing scrolls
 * horizontally.
 */
async function expectLongTextReflows(page, variant) {
  await page.setViewportSize(narrowViewport);
  await lengthenText(page);
  await expectAlertTextFits(page, variant);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the alert at 1280px and, with long text, at 320px.
 * Expected: the alert's text stays inside the alert without clipping or
 * overlap, and clear of the icon, in both layouts.
 */
async function expectTextSpacingKeepsTextReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectAlertTextFits(page, variant);
  await expectLongTextReflows(page, variant);
}

describe("default variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectLongTextReflows(page, "default");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectTextSpacingKeepsTextReadable(page, "default");
  });
});

describe("emergency variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectLongTextReflows(page, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectLongTextReflows(page, "error");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectTextSpacingKeepsTextReadable(page, "error");
  });
});

describe("info variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectLongTextReflows(page, "info");
  });
});

describe("no-header variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectLongTextReflows(page, "no-header");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectTextSpacingKeepsTextReadable(page, "no-header");
  });
});

describe("no-icon variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectLongTextReflows(page, "no-icon");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectTextSpacingKeepsTextReadable(page, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectLongTextReflows(page, "slim");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectTextSpacingKeepsTextReadable(page, "slim");
  });
});

describe("success variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectLongTextReflows(page, "success");
  });
});

describe("warning variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectLongTextReflows(page, "warning");
  });
});

describe("test variant", () => {
  test("[AL-R01] Long text wraps inside the viewport at 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectLongTextReflows(page, "test");
  });

  test("[AL-R02] Text spacing keeps the alert's text readable at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectTextSpacingKeepsTextReadable(page, "test");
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
   * Scenario: keep the error alert's text on one line, then run the reflow
   * check.
   * Expected: the check rejects text outside the viewport.
   */
  test("[AL-R01] Text that cannot wrap fails the reflow check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert__text { white-space: nowrap !important; }",
    });
    await expect(expectLongTextReflows(page, "error")).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: move the error alert's icon over the start of the text, then
   * run the reflow check.
   * Expected: the check rejects the icon, which now overlaps the text.
   */
  test("[AL-R01] An icon over the text fails the reflow check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert__body::before { left: 3rem !important; }",
    });
    await expect(expectLongTextReflows(page, "error")).rejects.toThrow(
      /Alert 1 icon overlaps/,
    );
  });

  /**
   * Scenario: fix the slim alert's body at its unspaced height with hidden
   * overflow, then run the text spacing check.
   * Expected: the check rejects text the body clips.
   */
  test("[AL-R02] An alert of fixed height fails the text spacing check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await page.addStyleTag({
      content:
        ".usa-alert__body { height: 56px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsTextReadable(page, "slim"),
    ).rejects.toThrow("Text is clipped by DIV");
  });
});
