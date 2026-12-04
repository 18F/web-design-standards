import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectTextAndFieldsFit } from "#components/usa-text-input/fit.mjs";
import {
  errorInput,
  errorTextarea,
  fillFields,
  input,
  showcase,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/** The review example's fields, each with the error the consumer shows. */
const reviewFields = [input, textarea].map((field) => ({
  ...field,
  errorId: `${field.id}-error`,
}));

describe("default variant", () => {
  test("[TI-R01] Labels, typed text and fields fit at 320px", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTextInput("default");
    await fillFields(page);
    await expectTextAndFieldsFit(page, [input, textarea], { typed: true });
  });

  test("[TI-R02] Text spacing keeps the labels, typed text and fields readable", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await fillFields(page);
    await expectTextAndFieldsFit(page, [input, textarea], { typed: true });
  });
});

describe("error variant", () => {
  test("[TI-R01] Labels, error messages, typed text and fields fit at 320px", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTextInput("error");
    await fillFields(page);
    await expectTextAndFieldsFit(page, [errorInput, errorTextarea], {
      typed: true,
    });
  });

  test("[TI-R02] Text spacing keeps the labels, error messages, typed text and fields readable", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await page.addStyleTag({ content: textSpacingCss() });
    await fillFields(page);
    await expectTextAndFieldsFit(page, [errorInput, errorTextarea], {
      typed: true,
    });
  });
});

describe("showcase variant", () => {
  test("[TI-R01] Every label, error message and field fits at 320px", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTextInput("showcase");
    await expectTextAndFieldsFit(page, showcase);
  });

  test("[TI-R02] Text spacing keeps every label, error message and field readable", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTextAndFieldsFit(page, showcase);
  });
});

describe("width-2xs configuration", () => {
  test("[TI-R01] Labels and narrow fields fit at 320px with text typed", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTextInput("width-2xs");
    await fillFields(page);
    await expectTextAndFieldsFit(page, [input, textarea]);
  });
});

describe("consumer review example", () => {
  test("[TI-R01] Labels, error messages and fields fit at 320px with the errors shown", async ({
    page,
    openTextInput,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTextInput("review");
    await page.getByRole("button", { name: "Review text" }).click();
    await expectTextAndFieldsFit(page, reviewFields);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the labels are held to 4px tall with hidden overflow at 320px.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[TI-R01] A clipped label at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await page.setViewportSize(narrowViewport);
      await openTextInput("default");
      await page.addStyleTag({
        content: ".usa-label { height: 4px; overflow: hidden; }",
      });
      await expect(
        expectTextAndFieldsFit(page, [input, textarea]),
      ).rejects.toThrow(/Text is clipped/);
    },
  );

  /**
   * Scenario: the typed text is painted transparent at 320px, so each field
   * shows no glyph.
   * Expected: the fit check rejects the input whose value paints nothing.
   */
  test(
    "[TI-R01] Transparent typed text at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await page.setViewportSize(narrowViewport);
      await openTextInput("default");
      await page.addStyleTag({
        content: ".usa-input, .usa-textarea { color: transparent; }",
      });
      await fillFields(page);
      await expect(
        expectTextAndFieldsFit(page, [input, textarea], { typed: true }),
      ).rejects.toThrow("The value must paint pixels");
    },
  );

  /**
   * Scenario: the typed text is set at 72px at 320px, wider than the input.
   * Expected: the fit check rejects the input whose text scrolls inside it.
   */
  test(
    "[TI-R01] Typed text wider than its field at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await page.setViewportSize(narrowViewport);
      await openTextInput("default");
      await page.addStyleTag({
        content: ".usa-input, .usa-textarea { font-size: 72px; }",
      });
      await fillFields(page);
      await expect(
        expectTextAndFieldsFit(page, [input, textarea], { typed: true }),
      ).rejects.toThrow("The text typed in input-type-text must fit its width");
    },
  );

  /**
   * Scenario: the error messages are shifted 200px right at 320px. The body's
   * `overflow-x: hidden` cuts the shifted message off at the right edge
   * instead of letting the page scroll to it.
   * Expected: the fit check rejects the message that ends outside the
   * viewport.
   */
  test(
    "[TI-R01] An error message pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await page.setViewportSize(narrowViewport);
      await openTextInput("error");
      await page.addStyleTag({
        content: ".usa-error-message { position: relative; left: 200px; }",
      });
      await expect(
        expectTextAndFieldsFit(page, [errorInput, errorTextarea]),
      ).rejects.toThrow(/ends outside the viewport/);
    },
  );

  /**
   * Scenario: with text spacing applied, the error messages are held to 10px
   * tall with hidden overflow.
   * Expected: the text spacing check rejects the clipped message.
   */
  test(
    "[TI-R02] A fixed-height error message fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          "main .usa-error-message { display: block; height: 10px !important; overflow: hidden !important; }",
      });
      await expect(
        expectTextAndFieldsFit(page, [errorInput, errorTextarea]),
      ).rejects.toThrow(/Text is clipped/);
    },
  );
});
