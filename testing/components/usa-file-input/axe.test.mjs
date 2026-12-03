import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  chooseFiles,
  fileState,
  invalidTypeMessage,
  multiple,
  photo,
  report,
  selectFiles,
  single,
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
  test("[FI-A01] Axe reports no violations before a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectNoAxeViolations(page);
  });

  test("[FI-A01] Axe reports no violations after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await selectFiles(page, single, [photo]);
    await expectNoAxeViolations(page);
  });
});

describe("multiple variant", () => {
  test("[FI-A01] Axe reports no violations after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectNoAxeViolations(page);
  });
});

describe("specific variant", () => {
  test("[FI-A01] Axe reports no violations after a rejection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await rejectPhoto(page);
    await expectNoAxeViolations(page);
  });
});

describe("wildcard variant", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("wildcard");
    await expectNoAxeViolations(page);
  });
});

describe("error variant", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("test pattern", () => {
  test("[FI-A01] Axe reports no violations after one input rejects a file", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("test");
    await rejectPhoto(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[FI-A01] Axe reports no violations", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("default", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[FI-A01] Axe reports no violations after a selection and during review", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("review");
    await selectFiles(page, multiple, [report, photo]);
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Review files" }).click();
    await expectFocus(page, "review-heading");
    await expectNoAxeViolations(page);
  });
});
