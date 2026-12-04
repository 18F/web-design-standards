import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  errorField,
  fieldLocator,
  instructions,
  multiple,
  photo,
  report,
  selectFiles,
  selectedHeading,
  single,
  specific,
  wildcard,
} from "#components/usa-file-input/files.mjs";

/**
 * The reviewed instructions of each input pair "Drag file(s) here", which
 * points at the drop target by location, with "choose from folder", which
 * names the action on its own. This protects the shipped wording; it does not
 * judge arbitrary consumer instructions.
 */
async function expectNonsensoryInstructions(page, fields) {
  for (const field of fields) {
    const target = fieldLocator(page, field).locator("xpath=..");
    const shown = target.locator(".usa-file-input__instructions");
    expect(await shown.isVisible()).toBe(true);
    expect(normalizeSpace(await shown.innerText())).toBe(instructions(field));
    const choose = shown.locator(".usa-file-input__choose");
    expect(await choose.isVisible()).toBe(true);
    expect(normalizeSpace(await choose.innerText())).toBe("choose from folder");
  }
}

/**
 * This is the copy contract for the shipped examples, not a judgment of
 * arbitrary application wording. Each visible label says what the input
 * takes, and each hint says which files to pick.
 */
async function expectLabelsAndHints(page, fields) {
  for (const field of fields) {
    const label = page.locator(`label[for="${field.id}"]`);
    expect(await label.isVisible()).toBe(true);
    expect(normalizeSpace(await label.innerText())).toBe(field.label);
    const hint = page.locator(`#${field.id}-hint`);
    if (!field.hint) {
      expect(await hint.count()).toBe(0);
      continue;
    }
    expect(await hint.isVisible()).toBe(true);
    expect(normalizeSpace(await hint.innerText())).toBe(field.hint);
  }
}

/**
 * After a selection the visible preview heading says how many files are
 * selected, and its action reads "Change file" or "Change files".
 */
async function expectPreviewHeading(page, field, files) {
  await selectFiles(page, field, files);
  const heading = fieldLocator(page, field)
    .locator("xpath=..")
    .locator(".usa-file-input__preview-heading");
  expect(await heading.isVisible()).toBe(true);
  expect(normalizeSpace(await heading.innerText())).toBe(
    selectedHeading(files),
  );
}

describe("default variant", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await expectNonsensoryInstructions(page, [single]);
    },
  );

  test(
    "[FI-C02] The label says what the input takes and the preview heading names one selected file",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await expectLabelsAndHints(page, [single]);
      await expectPreviewHeading(page, single, [report]);
    },
  );
});

describe("multiple variant", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await expectNonsensoryInstructions(page, [multiple]);
    },
  );

  test(
    "[FI-C02] The label and hint say what to choose and the preview heading counts the files",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await expectLabelsAndHints(page, [multiple]);
      await expectPreviewHeading(page, multiple, [report, photo]);
    },
  );
});

describe("specific variant", () => {
  test(
    "[FI-C02] The hint names the accepted file types",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("specific");
      await expectLabelsAndHints(page, [specific]);
    },
  );
});

describe("wildcard variant", () => {
  test(
    "[FI-C02] The hint names the accepted file types",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("wildcard");
      await expectLabelsAndHints(page, [wildcard]);
    },
  );
});

describe("error variant", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("error");
      await expectNonsensoryInstructions(page, [errorField]);
    },
  );
});

describe("disabled variant", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("disabled");
      await expectNonsensoryInstructions(page, [single]);
    },
  );
});

describe("aria-disabled variant", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("aria-disabled");
      await expectNonsensoryInstructions(page, [single]);
    },
  );
});

describe("test pattern", () => {
  test(
    "[FI-C01] The instructions keep a nonsensory choose from folder action",
    { tags: ["reviewed-copy"] },
    async ({ page, openFileInput }) => {
      await openFileInput("test");
      await expectNonsensoryInstructions(page, [single, specific]);
    },
  );
});
