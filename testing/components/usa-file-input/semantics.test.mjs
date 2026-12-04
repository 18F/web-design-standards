import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import {
  errorField,
  fieldLocator,
  fileState,
  invalidTypeMessage,
  multiple,
  photo,
  report,
  selectFiles,
  settledStatus,
  single,
  specific,
  wildcard,
  chooseFiles,
} from "#components/usa-file-input/files.mjs";

const snapshot = (page) => page.locator("#file-input-example").ariaSnapshot();

/** The input's accessible name, read from its accessibility snapshot. */
async function accessibleName(page, field) {
  const line = await fieldLocator(page, field).ariaSnapshot();
  const match = /^- '?button "(.*)"/.exec(line);
  expect(
    match,
    `The input must be exposed as a named button: ${line}`,
  ).not.toBe(null);
  return match[1];
}

/** The text of each element the input's aria-describedby lists, in order. */
const description = (page, field) =>
  fieldLocator(page, field).evaluate((element) =>
    (element.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        const matches = document.querySelectorAll(`[id="${id}"]`);
        return {
          count: matches.length,
          text: matches[0]?.textContent.trim(),
          visible: matches[0]?.checkVisibility() ?? false,
        };
      }),
  );

/**
 * The input is a button, the native file input's role, and its
 * aria-describedby resolves to exactly one visible element: its hint.
 */
async function expectButtonDescribedByHint(page, field) {
  expect(await fieldLocator(page, field).ariaSnapshot()).toMatch(/^- button /);
  expect(await description(page, field)).toEqual([
    { count: 1, text: field.hint, visible: true },
  ]);
}

/**
 * The name contains the visible label text before a selection and after one,
 * so speech input and screen readers identify the input as its label does.
 */
async function expectLabelInNameThroughSelection(page, field) {
  const label = page.locator(`label[for="${field.id}"]`);
  expect(await label.isVisible()).toBe(true);
  expect((await label.innerText()).trim()).toBe(field.label);
  expect(
    await accessibleName(page, field),
    "The input's name must contain its visible label",
  ).toContain(field.label);
  await selectFiles(page, field, [report]);
  expect(
    await accessibleName(page, field),
    "The input's name must still contain its visible label after a selection",
  ).toContain(field.label);
}

/**
 * The instructions and previews are aria-hidden and one screen-reader-only
 * polite status carries the selection, so the accessibility tree reads each
 * file name once.
 */
async function expectSelectionReadOnce(page, field) {
  await selectFiles(page, field, [report, photo]);
  const parts = await fieldLocator(page, field).evaluate((element) => {
    const root = element.closest(".usa-file-input");
    const previews = root.querySelectorAll(".usa-file-input__preview");
    const status = root.querySelectorAll(":scope > .usa-sr-only");
    return {
      instructionsHidden: root
        .querySelector(".usa-file-input__instructions")
        .getAttribute("aria-hidden"),
      previewCount: previews.length,
      previewsHidden: Array.from(previews).every(
        (preview) => preview.getAttribute("aria-hidden") === "true",
      ),
      statusCount: status.length,
      statusHidden: status[0].closest("[aria-hidden]") !== null,
      statusLive: status[0].getAttribute("aria-live"),
    };
  });
  expect(parts).toEqual({
    instructionsHidden: "true",
    previewCount: 2,
    previewsHidden: true,
    statusCount: 1,
    statusHidden: false,
    statusLive: "polite",
  });
  const tree = await snapshot(page);
  for (const name of [report.name, photo.name])
    expect(tree.split(name).length - 1, `${name} read once\n${tree}`).toBe(1);
  expect(tree).toContain(settledStatus(field, [report, photo]));
}

/** The name or the description of the input carries `message`. */
async function expectMessageExposed(page, field, message) {
  const exposed = [
    await accessibleName(page, field),
    ...(await description(page, field)).map(({ text }) => text),
  ].join(" ");
  expect(
    exposed,
    `The input's name or description must carry "${message}"`,
  ).toContain(message);
}

/** The input reports unavailable in the accessibility tree. */
async function expectInputDisabled(page) {
  expect(await fieldLocator(page, single).ariaSnapshot()).toMatch(
    /^- button ".*" \[disabled\]$/,
  );
}

describe("default variant", () => {
  /**
   * Scenario: read the single input's name, then select report.pdf and read
   * it again.
   * Expected: both names contain the visible label "Input accepts a single
   * file".
   */
  test(
    "[FI-S02] The input's name includes its visible label before and after a selection",
    { tags: ["FI-LABEL-RELATION-MISSING"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await expectLabelInNameThroughSelection(page, single);
    },
  );
});

describe("multiple variant", () => {
  test("[FI-S01] The input is exposed as a button described by its visible hint", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectButtonDescribedByHint(page, multiple);
  });

  /**
   * Scenario: read the multiple input's name, then select report.pdf and read
   * it again.
   * Expected: both names contain the visible label "Input accepts multiple
   * files".
   */
  test(
    "[FI-S02] The input's name includes its visible label before and after a selection",
    { tags: ["FI-LABEL-RELATION-MISSING"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await expectLabelInNameThroughSelection(page, multiple);
    },
  );

  test("[FI-S03] Previews are hidden from the accessibility tree and a polite status reads the files once", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectSelectionReadOnce(page, multiple);
  });

  /**
   * Scenario: every preview USWDS adds loses aria-hidden, so the accessibility
   * tree holds each file name in the preview and in the status.
   * Expected: the read-once check rejects the exposed previews.
   */
  test(
    "[FI-S03] A preview left in the accessibility tree fails the read-once check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await page.evaluate(() => {
        new window.MutationObserver(() =>
          document
            .querySelectorAll(".usa-file-input__preview[aria-hidden]")
            .forEach((preview) => preview.removeAttribute("aria-hidden")),
        ).observe(document.body, { childList: true, subtree: true });
      });
      await expect(expectSelectionReadOnce(page, multiple)).rejects.toThrow(
        /to deeply equal/,
      );
    },
  );
});

describe("specific variant", () => {
  test("[FI-S01] The input is exposed as a button described by its visible hint", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectButtonDescribedByHint(page, specific);
  });

  test("[FI-S07] A rejected file puts the type error in the input's name or description", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await chooseFiles(page, specific, [photo]);
    await expect
      .poll(async () => (await fileState(page, specific)).error)
      .toBe(invalidTypeMessage);
    await expectMessageExposed(page, specific, invalidTypeMessage);
  });

  /**
   * Scenario: after the rejection the error text is removed from the input's
   * aria-label.
   * Expected: the error exposure check rejects the input.
   */
  test(
    "[FI-S07] A rejected file with no error in its name fails the error exposure check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("specific");
      await chooseFiles(page, specific, [photo]);
      await expect
        .poll(async () => (await fileState(page, specific)).error)
        .toBe(invalidTypeMessage);
      await fieldLocator(page, specific).evaluate((element) =>
        element.setAttribute("aria-label", "Drag files here or choose"),
      );
      await expect(
        expectMessageExposed(page, specific, invalidTypeMessage),
      ).rejects.toThrow(/name or description must carry/);
    },
  );
});

describe("wildcard variant", () => {
  test("[FI-S01] The input is exposed as a button described by its visible hint", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("wildcard");
    await expectButtonDescribedByHint(page, wildcard);
  });
});

describe("error variant", () => {
  test("[FI-S01] The input is exposed as a button described by its visible hint", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await expectButtonDescribedByHint(page, errorField);
  });

  /**
   * Scenario: read the error input's name and the elements its
   * aria-describedby lists.
   * Expected: the name or description carries the visible error message
   * "Display a helpful error message".
   */
  test(
    "[FI-S06] The error message is part of the input's name or description",
    { tags: ["FI-ERROR-RELATION-MISSING"] },
    async ({ page, openFileInput }) => {
      await openFileInput("error");
      expect(
        await page.getByText(errorField.error, { exact: true }).isVisible(),
      ).toBe(true);
      await expectMessageExposed(page, errorField, errorField.error);
    },
  );
});

describe("disabled variant", () => {
  test("[FI-S04] The input is exposed as disabled", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("disabled");
    await expectInputDisabled(page);
  });
});

describe("aria-disabled variant", () => {
  test("[FI-S04] The input is exposed as disabled", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("aria-disabled");
    await expectInputDisabled(page);
  });

  /**
   * Scenario: choose report.pdf for the aria-disabled input, as the file
   * chooser or a drop would.
   * Expected: the input holds no file and shows no selected-file heading.
   */
  test(
    "[FI-S05] Choosing a file for an input exposed as disabled selects nothing",
    { tags: ["FI-ARIA-DISABLED"] },
    async ({ page, openFileInput }) => {
      await openFileInput("aria-disabled");
      await chooseFiles(page, single, [report]);
      expect(await fileState(page, single)).toMatchObject({
        files: [],
        heading: null,
      });
    },
  );
});
