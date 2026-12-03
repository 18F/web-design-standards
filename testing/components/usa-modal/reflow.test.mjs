import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import {
  expectLabelsFit,
  narrowViewport,
  textSpacingCss,
} from "#support/layout.mjs";
import {
  expectClosedAt,
  footerAction,
  openWithKey,
  tabWithinDialog,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

const textBlocks = `${wrapper} :is(.usa-modal__heading, h3, .usa-prose p, .usa-label, .usa-hint, .usa-modal__footer button)`;
/**
 * Heading, description and two footer actions. The nested form adds two
 * labels and a hint, and the long consumer content adds 24 section blocks.
 */
const blockCounts = { shipped: 4, "nested-form": 7, "long-content": 28 };

/** Nothing is lost horizontally and a keyboard user can still leave. */
async function expectReflowed(page, count) {
  await expectLabelsFit(page, {
    selector: textBlocks,
    noun: "Modal",
    count,
  });
  for (const selector of [".usa-modal-overlay", ".usa-modal"])
    expect(
      await page.$eval(selector, (node) => node.scrollWidth - node.clientWidth),
      `${selector} must not scroll horizontally`,
    ).toBeLessThanOrEqual(0);
  await tabWithinDialog(page, footerAction(2));
  await page.keyboard.press("Enter");
  await expectClosedAt(page);
}

/**
 * Opens `name` at 320px wide from the keyboard, with the text spacing
 * override when `spacing` is set and any extra `style`.
 */
async function openNarrow(page, openModal, name, { spacing, style } = {}) {
  await page.setViewportSize(narrowViewport);
  await openModal(name);
  if (spacing) await page.addStyleTag({ content: textSpacingCss(wrapper) });
  if (style) await page.addStyleTag({ content: style });
  await openWithKey(page);
  await waitForPaint(page);
}

describe("default variant", () => {
  test("[MD-R01] The dialog fits at 320px and still closes by keyboard", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "default");
    await expectReflowed(page, blockCounts.shipped);
  });

  test("[MD-R02] Text spacing keeps the dialog readable and closable by keyboard at 320px", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "default", { spacing: true });
    await expectReflowed(page, blockCounts.shipped);
  });
});

describe("large variant", () => {
  test("[MD-R01] The dialog fits at 320px and still closes by keyboard", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "large");
    await expectReflowed(page, blockCounts.shipped);
  });

  test("[MD-R02] Text spacing keeps the dialog readable and closable by keyboard at 320px", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "large", { spacing: true });
    await expectReflowed(page, blockCounts.shipped);
  });
});

describe("forced-action variant", () => {
  test("[MD-R01] The dialog fits at 320px and still closes by keyboard", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "forced-action");
    await expectReflowed(page, blockCounts.shipped);
  });

  test("[MD-R02] Text spacing keeps the dialog readable and closable by keyboard at 320px", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "forced-action", { spacing: true });
    await expectReflowed(page, blockCounts.shipped);
  });
});

describe("nested-form variant", () => {
  test("[MD-R01] The labels, hint, fields and actions fit at 320px and the dialog still closes by keyboard", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "nested-form");
    await expectReflowed(page, blockCounts["nested-form"]);
  });

  test("[MD-R02] Text spacing keeps labels, hint and actions readable and the dialog closable by keyboard at 320px", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "nested-form", { spacing: true });
    await expectReflowed(page, blockCounts["nested-form"]);
  });
});

describe("consumer long content example", () => {
  test("[MD-R01] Every section fits at 320px and the dialog still closes by keyboard", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "long-content");
    await expectReflowed(page, blockCounts["long-content"]);
  });

  test("[MD-R02] Text spacing keeps every section readable and the dialog closable by keyboard at 320px", async ({
    page,
    openModal,
  }) => {
    await openNarrow(page, openModal, "long-content", { spacing: true });
    await expectReflowed(page, blockCounts["long-content"]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: open the long content example at 320px wide with a heading
   * that cannot wrap.
   * Expected: the reflow check fails because the heading overflows the
   * dialog.
   */
  test(
    "[MD-R01] A heading that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openNarrow(page, openModal, "long-content", {
        style: ".usa-modal__heading { white-space: nowrap !important; }",
      });
      await expect(
        expectReflowed(page, blockCounts["long-content"]),
      ).rejects.toThrow(/horizontal|outside|clipped/);
    },
  );

  /**
   * Scenario: open the default dialog at 320px wide with the text spacing
   * override and a description fixed at 1.5em high with hidden overflow.
   * Expected: the text spacing check fails because the description is
   * clipped.
   */
  test(
    "[MD-R02] A fixed-height description fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openNarrow(page, openModal, "default", {
        spacing: true,
        style: `${wrapper} .usa-prose > p:first-child { height: 1.5em !important; overflow: hidden !important; }`,
      });
      await expect(expectReflowed(page, blockCounts.shipped)).rejects.toThrow(
        /clipped/,
      );
    },
  );
});
