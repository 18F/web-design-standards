import { describe } from "vitest";
import { test, expect } from "#components/usa-icon-list/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectIconsBesideText,
  expectItemsFit,
  expectTitlesClearOfParagraphs,
} from "#components/usa-icon-list/fit.mjs";

/**
 * Every item's text wraps inside the viewport without clipping or overlap,
 * and its icon stays beside the text, centered on the first line.
 */
async function expectItemsReflow(page, count) {
  await expectItemsFit(page, count);
  await expectIconsBesideText(page, count);
}

describe("default variant", () => {
  test("[IL-R01] Items wrap with each icon beside its first line at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("default");
    await expectItemsReflow(page, 3);
  });

  test("[IL-R02] Text spacing keeps every item readable with its icon beside it at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsReflow(page, 3);
  });
});

describe("custom-rich variant", () => {
  test("[IL-R01] Items wrap with each icon beside its first line at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("custom-rich");
    await expectItemsReflow(page, 3);
  });

  test("[IL-R02] Text spacing keeps every item readable with its icon beside it at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("custom-rich");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsReflow(page, 3);
    await expectTitlesClearOfParagraphs(page);
  });
});

describe("custom-size variant", () => {
  test("[IL-R01] Items wrap with each icon beside its first line at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("custom-size");
    await expectItemsReflow(page, 3);
  });

  test("[IL-R02] Text spacing keeps every item readable with its icon beside it at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("custom-size");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsReflow(page, 3);
  });
});

describe("rich variant", () => {
  test("[IL-R01] Items wrap with each icon beside its first line at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("rich");
    await expectItemsReflow(page, 3);
  });

  test("[IL-R02] Text spacing keeps every item readable with its icon beside it at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("rich");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsReflow(page, 3);
    await expectTitlesClearOfParagraphs(page);
  });
});

describe("simple variant", () => {
  test("[IL-R01] Items wrap with each icon beside its first line at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("simple");
    await expectItemsReflow(page, 4);
  });

  test("[IL-R02] Text spacing keeps every item readable with its icon beside it at 320px", async ({
    page,
    openIconList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIconList("simple");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsReflow(page, 4);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: the rich story's item text gets `white-space: nowrap` at 320px.
   * Expected: the fit check rejects item text outside the viewport.
   */
  test(
    "[IL-R01] Item text that cannot wrap fails the fit check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await page.setViewportSize(narrowViewport);
      await openIconList("rich");
      await page.addStyleTag({
        content: ".usa-icon-list__content { white-space: nowrap !important; }",
      });
      await expect(expectItemsFit(page, 3)).rejects.toThrow(
        "outside the viewport",
      );
    },
  );

  /**
   * Scenario: the default story's items stack their icon above their text at
   * 320px.
   * Expected: the icon placement check rejects each icon that is not left of
   * its text.
   */
  test(
    "[IL-R01] An icon stacked above its text fails the icon placement check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await page.setViewportSize(narrowViewport);
      await openIconList("default");
      await page.addStyleTag({
        content: ".usa-icon-list__item { flex-direction: column !important; }",
      });
      await expect(expectIconsBesideText(page, 3)).rejects.toThrow(
        "Item 1 (Wash your hands for 20 seconds with soap) icon must sit left of its text",
      );
    },
  );

  /**
   * Scenario: the rich story's icons drop to the bottom of their items, below
   * the first line of each wrapped title, at 320px.
   * Expected: the icon placement check rejects the first icon away from its
   * first line.
   */
  test(
    "[IL-R01] An icon beside the last line of its item fails the icon placement check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await page.setViewportSize(narrowViewport);
      await openIconList("rich");
      await page.addStyleTag({
        content: ".usa-icon-list__item { align-items: flex-end !important; }",
      });
      await expect(expectIconsBesideText(page, 3)).rejects.toThrow(
        "Item 1 (Donate cash when possible. Financial con) icon must be centered on the first line",
      );
    },
  );

  /**
   * Scenario: text spacing on the rich story with each item's text held to
   * 3em with hidden overflow at 320px.
   * Expected: the fit check rejects the clipped item text.
   */
  test(
    "[IL-R02] A fixed-height item under text spacing fails the fit check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await page.setViewportSize(narrowViewport);
      await openIconList("rich");
      await page.addStyleTag({
        content: `${textSpacingCss()} .usa-icon-list__content { height: 3em !important; overflow: hidden !important; }`,
      });
      await expect(expectItemsFit(page, 3)).rejects.toThrow(/clipped/);
    },
  );

  /**
   * Scenario: text spacing on the rich story with each title held to 1em at
   * 320px, so its wrapped text spills down onto its paragraph while every
   * item still fits.
   * Expected: the title overlap check rejects the first title whose text
   * runs into its paragraph's text.
   */
  test(
    "[IL-R02] A title of fixed height under text spacing fails the title overlap check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await page.setViewportSize(narrowViewport);
      await openIconList("rich");
      await page.addStyleTag({
        content: `${textSpacingCss()} .usa-icon-list__title { height: 1em !important; }`,
      });
      await expectItemsFit(page, 3);
      await expect(expectTitlesClearOfParagraphs(page)).rejects.toThrow(
        "Item 1 (Donate cash when possible. Financial con) title text must end above its paragraph text",
      );
    },
  );
});
