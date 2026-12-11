import { describe } from "vitest";
import { axText } from "#support/accessibility-tree.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import {
  fullViewport,
  trails,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * Scenario: at 1280px, where a separator icon follows each link, and at
 * 320px, where a back arrow precedes the parent link, read the text
 * Chromium's accessibility tree exposes inside the breadcrumb, which screen
 * readers read.
 * Expected: it is exactly the link labels and the current page, so the
 * icons, drawn with CSS, add no characters a screen reader would read.
 */
async function expectIconsSilent(page, variant) {
  const { links, current } = trails[variant];
  for (const viewport of [fullViewport, narrowViewport]) {
    await page.setViewportSize(viewport);
    expect(
      await axText(page, "nav.usa-breadcrumb"),
      `Text the breadcrumb exposes at ${viewport.width}px`,
    ).toBe([...links, current].join(""));
  }
}

describe("default variant", () => {
  test("[BC-S03] The icons add no text to the accessibility tree at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectIconsSilent(page, "default");
  });
});

describe("truncate variant", () => {
  test("[BC-S03] The icons add no text to the accessibility tree at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectIconsSilent(page, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-S03] The icons add no text to the accessibility tree at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectIconsSilent(page, "metadata");
  });

  /**
   * Scenario: draw the separators with a "›" character as CSS content, then
   * run the icon text check.
   * Expected: the check rejects the text the separators add.
   */
  test(
    "[BC-S03] A separator drawn as a text character fails the icon text check",
    { tags: ["control"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("metadata");
      await page.addStyleTag({
        content:
          '.usa-breadcrumb__list-item:not(:last-child)::after { content: "\\203A" !important; }',
      });
      await expect(expectIconsSilent(page, "metadata")).rejects.toThrow(
        "Text the breadcrumb exposes at 1280px",
      );
    },
  );
});
