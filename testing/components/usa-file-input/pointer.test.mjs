import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { clickCenter, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  fieldLocator,
  fileState,
  multiple,
  photo,
  report,
  selectFiles,
  selectedHeading,
  settledStatus,
  single,
  specific,
  statusDelay,
} from "#components/usa-file-input/files.mjs";

/**
 * Each input in the variant holds an uncovered 24 by 24 px square where the
 * pointer reaches it, the drop target it fills included.
 */
async function expectInputTargetsMeetMinimumSize(page, fields) {
  const inputs = page.locator(".usa-file-input__input");
  expect(await inputs.evaluateAll((all) => all.map(({ id }) => id))).toEqual(
    fields.map(({ id }) => id),
  );
  const targets = await expectTargetSizeMinimum(inputs, { spacing: false });
  expect(targets).toHaveLength(fields.length);
}

/** Collects every file chooser the page opens from now on. */
function watchChoosers(page) {
  const opened = [];
  page.on("filechooser", (chooser) => opened.push(chooser));
  return opened;
}

/**
 * Pressing the mouse on the input opens nothing, and releasing it away from
 * the input still opens nothing and selects nothing. Pressing and releasing on
 * the input opens the chooser once.
 */
async function expectChooserOpensOnRelease(page, field) {
  const opened = watchChoosers(page);
  const input = fieldLocator(page, field);
  const expectNoChooser = async (moment) => {
    await nextFrames(page);
    expect(opened, `File choosers opened after ${moment}`).toEqual([]);
  };
  await pressAndRelease(page, input, true, () => expectNoChooser("the press"));
  await expectNoChooser("releasing off the input");
  expect((await fileState(page, field)).files).toEqual([]);
  await pressAndRelease(page, input, false, () =>
    expectNoChooser("the second press"),
  );
  await expect.poll(() => opened.length).toBe(1);
}

/**
 * One click at the input's center opens the chooser, and the files chosen
 * there become the selection: no drag is needed to add files.
 */
async function expectClickChoosesFiles(page, field, files) {
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    clickCenter(page, fieldLocator(page, field)),
  ]);
  await chooser.setFiles(files);
  await expect
    .poll(async () => (await fileState(page, field)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(field, files));
  expect(await fileState(page, field)).toMatchObject({
    files: files.map(({ name }) => name),
    heading: selectedHeading(files),
  });
  await expectFocus(page, field.id);
}

describe("default variant", () => {
  test("[FI-P01] The input is at least 24px and uncovered", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectInputTargetsMeetMinimumSize(page, [single]);
  });

  /**
   * Scenario: the input is forced to 20px tall.
   * Expected: the target size check rejects the input for holding no
   * uncovered 24 by 24 square.
   */
  test(
    "[FI-P01] An input shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await page.addStyleTag({
        content: `#${single.id} { height: 20px !important; min-height: 0 !important; }`,
      });
      await expect(
        expectInputTargetsMeetMinimumSize(page, [single]),
      ).rejects.toThrow(
        /input#file-input-single.* holds no uncovered 24x24 square/,
      );
    },
  );

  test("[FI-P02] Pressing the input and releasing elsewhere opens no file chooser", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectChooserOpensOnRelease(page, single);
  });

  /**
   * Scenario: the input opens its file chooser on mouse down.
   * Expected: the pointer cancellation check rejects the chooser opened by the
   * press.
   */
  test(
    "[FI-P02] An input that opens the chooser on mouse down fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await fieldLocator(page, single).evaluate((element) =>
        element.addEventListener("mousedown", () => element.click()),
      );
      await expect(expectChooserOpensOnRelease(page, single)).rejects.toThrow(
        /File choosers opened after the press/,
      );
    },
  );

  test("[FI-P03] A click opens the file chooser and selects a file without dragging", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectClickChoosesFiles(page, single, [report]);
  });
});

describe("multiple variant", () => {
  test("[FI-P01] The input is at least 24px and uncovered after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectInputTargetsMeetMinimumSize(page, [multiple]);
  });

  test("[FI-P03] A click opens the file chooser and selects files without dragging", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectClickChoosesFiles(page, multiple, [report, photo]);
  });
});

describe("test pattern", () => {
  test("[FI-P01] Both inputs are at least 24px and uncovered", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("test");
    await expectInputTargetsMeetMinimumSize(page, [single, specific]);
  });
});
