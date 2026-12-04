import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  dropFiles,
  errorField,
  fieldLocator,
  fileState,
  invalidTypeMessage,
  multiple,
  notes,
  openChooserWith,
  photo,
  report,
  selectFiles,
  selectedHeading,
  settledStatus,
  specific,
  statusDelay,
  tabToInput,
  wildcard,
} from "#components/usa-file-input/files.mjs";

/** The type error preventInvalidFiles adds inside the drop target. */
const typeError = (page, field) =>
  fieldLocator(page, field)
    .locator("xpath=..")
    .locator(".usa-file-input__accepted-files-message");

/**
 * A dropped file the input does not accept is removed, and the drop target
 * shows the type error as visible text in its invalid state.
 */
async function expectDropRejected(page, field, files) {
  await dropFiles(page, field, files);
  expect(await typeError(page, field).isVisible()).toBe(true);
  expect(await fileState(page, field)).toMatchObject({
    files: [],
    heading: null,
    previews: [],
    error: invalidTypeMessage,
    invalid: true,
  });
}

/**
 * After a rejection the hint that names the accepted types is still visible
 * text above the drop target and still describes the input, so the correction
 * is given where the error shows.
 */
async function expectAcceptedTypesKept(page, field) {
  const hint = page.locator(`#${field.id}-hint`);
  expect(
    await hint.isVisible(),
    "The accepted types must stay visible after a rejection",
  ).toBe(true);
  expect((await hint.innerText()).trim()).toBe(field.hint);
  const input = fieldLocator(page, field);
  expect(
    (await input.getAttribute("aria-describedby"))?.split(/\s+/),
  ).toContain(`${field.id}-hint`);
  const [hintBox, targetBox] = await Promise.all([
    hint.boundingBox(),
    input.locator("xpath=..").boundingBox(),
  ]);
  expect(hintBox.y + hintBox.height).toBeLessThanOrEqual(targetBox.y);
}

async function expectFocusedText(page, name) {
  expect((await page.locator(":focus").innerText()).trim()).toBe(name);
}

/**
 * The consumer upload form lets a person check and change files before
 * anything is sent. Choosing files only selects them; Review files shows their
 * names, Change files returns to the input with the files kept, and only
 * Submit files records them.
 */
async function expectReviewBeforeSubmit(page) {
  const files = [report, photo];
  const names = files.map(({ name }) => name);
  await tabToInput(page, multiple);
  const chooser = await openChooserWith(page, "Space");
  await chooser.setFiles(files);
  await expect
    .poll(async () => (await fileState(page, multiple)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(multiple, files));
  expect(
    await page.locator("#upload-review").isHidden(),
    "The review step must wait for the Review files button",
  ).toBe(true);
  await expectFocus(page, multiple.id);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Review files");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#upload-summary li").allInnerTexts()).toEqual(
    names,
  );
  expect(await page.evaluate(() => window.submissions)).toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Change files");
  await page.keyboard.press("Enter");
  await expectFocus(page, multiple.id);
  expect(await fileState(page, multiple)).toMatchObject({
    files: names,
    heading: selectedHeading(files),
  });
  expect(await page.locator("#upload-receipt").innerText()).toBe("");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Submit files");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.submissions)).toEqual([names]);
  expect(await page.locator("#upload-receipt").innerText()).toBe(
    `Files submitted: ${names.join(", ")}`,
  );
}

describe("specific variant", () => {
  test("[FI-E01] A dropped file of the wrong type is removed and a visible error names the problem", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectDropRejected(page, specific, [photo]);
  });

  test("[FI-E02] Choosing an accepted file clears the type error", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectDropRejected(page, specific, [photo]);
    await selectFiles(page, specific, [report, notes]);
    expect(await typeError(page, specific).count()).toBe(0);
    expect(await fileState(page, specific)).toMatchObject({
      heading: selectedHeading([report, notes]),
      error: null,
      invalid: false,
    });
  });

  test("[FI-E05] A rejected file leaves the accepted types in visible text next to the error", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectDropRejected(page, specific, [photo]);
    await expectAcceptedTypesKept(page, specific);
  });

  /**
   * Scenario: the hint is hidden once the drop target is in its invalid
   * state, then a file of the wrong type is dropped.
   * Expected: the accepted types check rejects the missing hint.
   */
  test(
    "[FI-E05] A hint hidden on rejection fails the accepted types check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("specific");
      await page.addStyleTag({
        content:
          ".usa-form-group:has(.has-invalid-file) .usa-hint { display: none !important; }",
      });
      await expectDropRejected(page, specific, [photo]);
      await expect(expectAcceptedTypesKept(page, specific)).rejects.toThrow(
        "The accepted types must stay visible after a rejection",
      );
    },
  );
});

describe("wildcard variant", () => {
  test("[FI-E01] A dropped file of the wrong type is removed and a visible error names the problem", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("wildcard");
    await expectDropRejected(page, wildcard, [report]);
  });

  test("[FI-E02] Choosing an accepted file clears the type error", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("wildcard");
    await expectDropRejected(page, wildcard, [report]);
    await selectFiles(page, wildcard, [photo]);
    expect(await typeError(page, wildcard).count()).toBe(0);
    expect(await fileState(page, wildcard)).toMatchObject({
      error: null,
      invalid: false,
    });
  });

  test("[FI-E05] A rejected file leaves the accepted types in visible text next to the error", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("wildcard");
    await expectDropRejected(page, wildcard, [report]);
    await expectAcceptedTypesKept(page, wildcard);
  });
});

describe("error variant", () => {
  test("[FI-E03] The error message is visible text above the input in an error-styled group", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    const message = page.locator(`#${errorField.id}-alert`);
    expect(await message.isVisible()).toBe(true);
    expect((await message.innerText()).trim()).toBe(errorField.error);
    const [messageBox, targetBox] = await Promise.all([
      message.boundingBox(),
      fieldLocator(page, errorField)
        .locator("xpath=ancestor::*[contains(@class,'usa-file-input__target')]")
        .boundingBox(),
    ]);
    expect(messageBox.y + messageBox.height).toBeLessThanOrEqual(targetBox.y);
    expect(
      await message.evaluate((element) =>
        element
          .closest(".usa-form-group")
          .classList.contains("usa-form-group--error"),
      ),
    ).toBe(true);
  });
});

describe("consumer review example", () => {
  test("[FI-E04] Chosen files are reviewed, changed and submitted only on request", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("review");
    await expectReviewBeforeSubmit(page);
  });

  /**
   * Scenario: the upload form submits itself as soon as files are chosen, so
   * the review step opens without the Review files button.
   * Expected: the review check rejects the form, and the review step is
   * showing.
   */
  test(
    "[FI-E04] A form that reviews on choosing fails the review check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("review");
      await fieldLocator(page, multiple).evaluate((element) =>
        element.addEventListener("change", () => element.form.requestSubmit()),
      );
      await expect(expectReviewBeforeSubmit(page)).rejects.toThrow(
        /The review step must wait for the Review files button/,
      );
      expect(await page.locator("#upload-review").isVisible()).toBe(true);
    },
  );
});
