import { describe, expect, test } from "vitest";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import { expectTextAndInputFit } from "#components/usa-file-input/fit.mjs";
import {
  fieldLocator,
  fileState,
  multiple,
  photo,
  preparePage,
  report,
  selectedHeading,
  settledStatus,
  statusDelay,
} from "#components/usa-file-input/files.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer, preparePage });

/**
 * A phone has no hover and a coarse pointer, so USWDS drops the drag phrase:
 * the instructions and the input's name read "Choose from folder".
 */
const touchInstructions = "Choose from folder";

/**
 * On an emulated phone the instructions offer only choosing, a tap on the
 * drop target opens the file chooser, and the chosen files become the
 * selection. Label, hint, preview heading and previews fit without horizontal
 * scrolling in portrait and after rotating to landscape, and the rotation
 * keeps the selection.
 */
async function expectTapChooseAndRotate(page) {
  const files = [report, photo];
  const names = files.map(({ name }) => name);
  await page.locator(".usa-file-input[data-enhanced]").waitFor();
  expect(await isOrientation(page, "portrait")).toBe(true);
  expect(
    (await page.locator(".usa-file-input__instructions").innerText()).trim(),
  ).toBe(touchInstructions);
  expect((await fileState(page, multiple)).name).toBe(touchInstructions);
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    fieldLocator(page, multiple).tap(),
  ]);
  expect(chooser.isMultiple()).toBe(true);
  await chooser.setFiles(files);
  await expect
    .poll(async () => (await fileState(page, multiple)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(multiple, files));
  expect(await fileState(page, multiple)).toMatchObject({
    files: names,
    heading: selectedHeading(files),
  });
  await expectTextAndInputFit(page, 5);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectTextAndInputFit(page, 5);
  expect(await fileState(page, multiple)).toMatchObject({
    files: names,
    heading: selectedHeading(files),
  });
}

describe("multiple variant", () => {
  test("[FI-T02] A tap opens the file chooser, and the selection fits in portrait and landscape", async () => {
    await withDevicePage("multiple", expectTapChooseAndRotate);
  });

  /**
   * Scenario: on an emulated phone, the preview heading is held to 4px tall
   * with hidden overflow.
   * Expected: the device fit check rejects the clipped heading.
   */
  test(
    "[FI-T02] A clipped preview heading fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("multiple", async (page) => {
        await page.addStyleTag({
          content:
            ".usa-file-input__preview-heading { height: 4px !important; overflow: hidden !important; }",
        });
        await expect(expectTapChooseAndRotate(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
