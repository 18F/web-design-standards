import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectTextAndInputFit } from "#components/usa-file-input/fit.mjs";
import {
  chooseFiles,
  fileState,
  invalidTypeMessage,
  multiple,
  photo,
  report,
  selectFiles,
  specific,
} from "#components/usa-file-input/files.mjs";

/** Rejects `photo` in the specific input and waits for the type error. */
async function rejectPhoto(page) {
  await chooseFiles(page, specific, [photo]);
  await expect
    .poll(async () => (await fileState(page, specific)).error)
    .toBe(invalidTypeMessage);
}

describe("default variant", () => {
  test("[FI-R01] Text and the drop target fit at 320px before a selection", async ({
    page,
    openFileInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFileInput();
    await expectTextAndInputFit(page, 3);
  });

  /**
   * Scenario: the instructions are held to 4px tall, without padding, with
   * hidden overflow at 320px.
   * Expected: the fit check rejects the clipped instructions.
   */
  test(
    "[FI-R01] An instructions box clipped at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.setViewportSize(narrowViewport);
      await openFileInput();
      await page.addStyleTag({
        content:
          ".usa-file-input__instructions { height: 4px !important; padding: 0 !important; overflow: hidden !important; }",
      });
      await expect(expectTextAndInputFit(page, 3)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  test("[FI-R02] Text spacing keeps text fully visible before a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTextAndInputFit(page, 3);
  });
});

describe("multiple variant", () => {
  test("[FI-R01] Text and the drop target fit at 320px after a selection", async ({
    page,
    openFileInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectTextAndInputFit(page, 5);
  });

  /**
   * Scenario: the hint is shifted 200px right at 320px. The body's
   * `overflow-x: hidden` cuts the shifted hint off at the right edge instead
   * of letting the page scroll to it.
   * Expected: the fit check rejects the hint that ends outside the viewport.
   */
  test(
    "[FI-R01] A hint pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.setViewportSize(narrowViewport);
      await openFileInput("multiple");
      await page.addStyleTag({
        content: ".usa-hint { position: relative; left: 200px; }",
      });
      await expect(expectTextAndInputFit(page, 4)).rejects.toThrow(
        /ends outside the viewport/,
      );
    },
  );

  test("[FI-R02] Text spacing keeps text fully visible after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await page.addStyleTag({ content: textSpacingCss() });
    await selectFiles(page, multiple, [report, photo]);
    await expectTextAndInputFit(page, 5);
  });

  /**
   * Scenario: with text spacing applied, the preview heading is held to 10px
   * tall with hidden overflow.
   * Expected: the text spacing check rejects the clipped heading.
   */
  test(
    "[FI-R02] A fixed-height preview heading fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          ".usa-file-input__preview-heading { height: 10px !important; overflow: hidden !important; }",
      });
      await selectFiles(page, multiple, [report, photo]);
      await expect(expectTextAndInputFit(page, 5)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );
});

describe("specific variant", () => {
  test("[FI-R01] Text and the drop target fit at 320px after a rejection", async ({
    page,
    openFileInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFileInput("specific");
    await rejectPhoto(page);
    await expectTextAndInputFit(page, 4, { typeErrors: 1 });
  });

  test("[FI-R02] Text spacing keeps text fully visible after a rejection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await page.addStyleTag({ content: textSpacingCss() });
    await rejectPhoto(page);
    await expectTextAndInputFit(page, 4, { typeErrors: 1 });
  });

  /**
   * Scenario: the type error is pulled 48px up at 320px, onto the
   * instructions.
   * Expected: the fit check rejects the type error over the instructions.
   */
  test(
    "[FI-R01] A type error over the instructions at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.setViewportSize(narrowViewport);
      await openFileInput("specific");
      await page.addStyleTag({
        content:
          ".usa-file-input__accepted-files-message { margin-top: -48px !important; }",
      });
      await rejectPhoto(page);
      await expect(
        expectTextAndInputFit(page, 4, { typeErrors: 1 }),
      ).rejects.toThrow(/The type error overlaps/);
    },
  );
});

describe("error variant", () => {
  test("[FI-R01] Text and the drop target fit at 320px with an error message", async ({
    page,
    openFileInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openFileInput("error");
    await expectTextAndInputFit(page, 5);
  });

  test("[FI-R02] Text spacing keeps text fully visible with an error message", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTextAndInputFit(page, 5);
  });
});
