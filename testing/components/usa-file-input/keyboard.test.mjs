import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import { pauseClock } from "#support/isolation.mjs";
import {
  chooseFiles,
  fileState,
  invalidTypeMessage,
  multiple,
  notes,
  openChooserWith,
  photo,
  report,
  settledStatus,
  single,
  specific,
  statusDelay,
  tabToInput,
} from "#components/usa-file-input/files.mjs";

/**
 * Tab from the sentinel visits each id in `ids` and then the next control;
 * Shift+Tab walks back out the same way.
 */
async function expectTabThrough(page, ids) {
  await page.locator("#before-file-input").focus();
  await expectFocusSequence(page, "Tab", [...ids, "after-file-input"]);
  await expectFocusSequence(page, "Shift+Tab", [
    ...ids.toReversed(),
    "before-file-input",
  ]);
}

/**
 * Tab reaches the input, `key` opens the browser's file chooser, and the files
 * chosen there become the selection while focus stays on the input.
 */
async function expectKeyChoosesFiles(page, field, key, files) {
  await tabToInput(page, field);
  const chooser = await openChooserWith(page, key);
  expect(chooser.isMultiple()).toBe(field.items === "files");
  await chooser.setFiles(files);
  await expect
    .poll(async () => (await fileState(page, field)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(field, files));
  expect((await fileState(page, field)).files).toEqual(
    files.map(({ name }) => name),
  );
  await expectFocus(page, field.id);
}

/** The review example's form and review step and what it has submitted. */
const reviewState = (page) =>
  page.evaluate(() => ({
    formHidden: document.querySelector("#upload-form").hidden,
    reviewHidden: document.querySelector("#upload-review").hidden,
    submissions: window.submissions,
  }));

/**
 * On a paused clock in the review example, `interact` runs and every pending
 * USWDS timer fires, then the URL, windows and focus are unchanged, the form
 * is still showing and nothing was submitted.
 */
async function expectReviewUnchangedBy(page, openFileInput, interact) {
  await pauseClock(page);
  await observeWindowRequests(page);
  await openFileInput("review");
  await expectNoContextChange(page, async () => {
    await interact();
    await page.clock.runFor(statusDelay);
  });
  await expectFocus(page, multiple.id);
  expect(await reviewState(page)).toEqual({
    formHidden: false,
    reviewHidden: true,
    submissions: [],
  });
}

describe("default variant", () => {
  test("[FI-K01] Tab and Shift+Tab move into and out of the input in order", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectTabThrough(page, [single.id]);
  });

  test("[FI-K02] Space opens the file chooser and the chosen file becomes the selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectKeyChoosesFiles(page, single, "Space", [report]);
  });

  test("[FI-K02] Enter opens the file chooser and the chosen file becomes the selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectKeyChoosesFiles(page, single, "Enter", [report]);
  });
});

describe("multiple variant", () => {
  test("[FI-K02] Space opens the file chooser and the chosen files become the selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectKeyChoosesFiles(page, multiple, "Space", [report, photo]);
  });
});

describe("specific variant", () => {
  test("[FI-K03] Tab and Shift+Tab leave the input after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectKeyChoosesFiles(page, specific, "Space", [report, notes]);
    await expectTabThrough(page, [specific.id]);
  });

  test("[FI-K03] Tab and Shift+Tab leave the input after it rejects a file", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await chooseFiles(page, specific, [photo]);
    await expect
      .poll(async () => (await fileState(page, specific)).error)
      .toBe(invalidTypeMessage);
    await expectTabThrough(page, [specific.id]);
  });
});

describe("test pattern", () => {
  test("[FI-K01] Tab and Shift+Tab move through both inputs in order", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("test");
    await expectTabThrough(page, [single.id, specific.id]);
  });
});

describe("disabled variant", () => {
  test("[FI-K04] Tab and Shift+Tab skip the disabled input", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("disabled");
    await expectTabThrough(page, []);
  });
});

describe("aria-disabled variant", () => {
  test("[FI-K05] Tab and Shift+Tab still reach the aria-disabled input in order", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("aria-disabled");
    await expectTabThrough(page, [single.id]);
  });
});

describe("consumer review example", () => {
  test("[FI-K06] Focusing the input with Tab does not submit, navigate or move focus", async ({
    page,
    openFileInput,
  }) => {
    await expectReviewUnchangedBy(page, openFileInput, async () => {
      await page.locator("#before-file-input").focus();
      await page.keyboard.press("Tab");
    });
  });

  test("[FI-K07] Choosing files from the keyboard does not submit, navigate or move focus", async ({
    page,
    openFileInput,
  }) => {
    await expectReviewUnchangedBy(page, openFileInput, async () => {
      await tabToInput(page, multiple);
      const chooser = await openChooserWith(page, "Space");
      await chooser.setFiles([report, photo]);
    });
    expect(await fileState(page, multiple)).toMatchObject({
      files: [report.name, photo.name],
      status: settledStatus(multiple, [report, photo]),
    });
  });
});
