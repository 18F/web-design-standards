import { describe } from "vitest";
import { axProperties, axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import {
  multiple,
  photo,
  report,
  selectFiles,
  settledStatus,
  single,
} from "#components/usa-file-input/files.mjs";

const srStatus = (field) => `.usa-file-input:has(#${field.id}) > .usa-sr-only`;

/**
 * Screen readers hear the status through the accessibility tree, not the DOM:
 * the region is exposed, polite and carries the status for `files`.
 */
async function expectStatusExposed(page, field, files) {
  expect(
    await axProperties(page, srStatus(field)),
    `${field.id} status region in the accessibility tree`,
  ).toMatchObject({ ignored: false, live: "polite" });
  expect(
    await axText(page, srStatus(field)),
    `${field.id} status text in the accessibility tree`,
  ).toBe(settledStatus(field, files));
}

/**
 * Before a selection the tree carries the empty status, and once `files` are
 * chosen and the status settles it carries their names instead.
 */
async function expectSelectionExposed(page, field, files) {
  await expectStatusExposed(page, field, []);
  await selectFiles(page, field, files);
  await expectStatusExposed(page, field, files);
}

describe("default variant", () => {
  test("[FI-S08] The accessibility tree exposes the status as polite with the chosen file's name", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectSelectionExposed(page, single, [report]);
  });

  /**
   * Scenario: the settled status keeps its text in the DOM, but that text is
   * wrapped in an aria-hidden span.
   * Expected: the status exposure check rejects the region for carrying no
   * text in the accessibility tree.
   */
  test(
    "[FI-S08] A status with its text hidden from the accessibility tree fails the status exposure check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await selectFiles(page, single, [report]);
      await page.locator(srStatus(single)).evaluate((status) => {
        const hidden = document.createElement("span");
        hidden.setAttribute("aria-hidden", "true");
        hidden.append(...status.childNodes);
        status.append(hidden);
      });
      await expect(expectStatusExposed(page, single, [report])).rejects.toThrow(
        "file-input-single status text in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the status region loses aria-live.
   * Expected: the status exposure check rejects the region's politeness.
   */
  test(
    "[FI-S08] A status region without aria-live fails the status exposure check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await page
        .locator(srStatus(single))
        .evaluate((status) => status.removeAttribute("aria-live"));
      await expect(expectStatusExposed(page, single, [])).rejects.toThrow(
        "file-input-single status region in the accessibility tree",
      );
    },
  );
});

describe("multiple variant", () => {
  test("[FI-S08] The accessibility tree exposes the status as polite with the chosen files' count and names", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectSelectionExposed(page, multiple, [report, photo]);
  });
});
