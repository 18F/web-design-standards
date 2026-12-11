import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectFocus } from "#support/focus.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectTextAndInputFit } from "#components/usa-file-input/fit.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedFileInput,
} from "#components/usa-file-input/zoom.mjs";
import {
  chooseFiles,
  fileState,
  invalidTypeMessage,
  multiple,
  openChooserWith,
  photo,
  report,
  settledStatus,
  specific,
  statusDelay,
  tabToInput,
} from "#components/usa-file-input/files.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom, runs `run`
 * with zoom confirmed before and after, and closes the profile. A failure
 * names the factor.
 */
async function withZoomedFileInput(variant, factor, run) {
  const zoomed = await openZoomedFileInput(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await run(zoomed.page);
    await expectZoomUnchanged(zoomed, factor);
  } catch (error) {
    error.message = `${factor * 100}%: ${error.message}`;
    throw error;
  } finally {
    await zoomed.close();
  }
}

/**
 * Label, hint, instructions and drop target fit, Tab and Space open the file
 * chooser, and after two files are chosen the label, hint, preview heading
 * and previews still fit.
 */
async function expectKeyboardChoiceKeepsTextFit(page) {
  const files = [report, photo];
  await expectTextAndInputFit(page, 4);
  await tabToInput(page, multiple);
  const chooser = await openChooserWith(page, "Space");
  await chooser.setFiles(files);
  await expect
    .poll(async () => (await fileState(page, multiple)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(multiple, files));
  await expectFocus(page, multiple.id);
  await expectTextAndInputFit(page, 5);
}

/** After a rejected file, the label, hint, instructions and type error fit. */
async function expectRejectionFits(page) {
  await chooseFiles(page, specific, [photo]);
  await expect
    .poll(async () => (await fileState(page, specific)).error)
    .toBe(invalidTypeMessage);
  await expectTextAndInputFit(page, 4, { typeErrors: 1 });
}

describe("multiple variant", () => {
  test("[FI-Z01] Text fits and the keyboard chooses files from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await withZoomedFileInput(
        "multiple",
        factor,
        expectKeyboardChoiceKeepsTextFit,
      );
  });

  test("[FI-Z02] Text fits and the keyboard chooses files at 400% zoom", async () => {
    await withZoomedFileInput("multiple", 4, expectKeyboardChoiceKeepsTextFit);
  });
});

describe("specific variant", () => {
  test("[FI-Z01] Text and the type error fit at 200% zoom", async () => {
    await withZoomedFileInput("specific", 2, expectRejectionFits);
  });

  test("[FI-Z02] Text and the type error fit at 400% zoom", async () => {
    await withZoomedFileInput("specific", 4, expectRejectionFits);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail at browser zoom and prove the
   * fit check rejects it.
   * Scenario: at 200% zoom the viewport is 640px wide, and the drop target is
   * fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the drop target that ends outside the
   * viewport.
   */
  test(
    "[FI-Z01] A drop target wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedFileInput("multiple", 2, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-file-input__target { max-width: none !important; width: 700px !important; }",
        });
        await expect(expectTextAndInputFit(page, 4)).rejects.toThrow(
          /div "Drag files here or choose from folder" ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the label is held to 6px tall with hidden overflow,
   * so it clips its own text.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[FI-Z02] A clipped label at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedFileInput("multiple", 4, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-label { height: 6px !important; overflow: hidden !important; }",
        });
        await expect(expectTextAndInputFit(page, 4)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
