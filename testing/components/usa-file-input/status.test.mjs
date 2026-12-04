import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { pauseClock } from "#support/isolation.mjs";
import {
  chooseFiles,
  fieldLocator,
  fileState,
  invalidTypeMessage,
  multiple,
  notes,
  openChooserWith,
  photo,
  report,
  selectedHeading,
  settledStatus,
  single,
  specific,
  statusDelay,
  tabToInput,
} from "#components/usa-file-input/files.mjs";

/**
 * On a paused clock, Space opens the chooser on the focused input, `files` are
 * chosen there, and every pending USWDS timer runs.
 */
async function chooseWithKeyboard(page, field, files) {
  await tabToInput(page, field);
  const chooser = await openChooserWith(page, "Space");
  await chooser.setFiles(files);
  await page.clock.runFor(statusDelay);
}

/**
 * The polite status carries the settled selection and focus stays on the
 * input, so the announcement does not interrupt or move the person.
 */
async function expectAnnounced(page, field, files) {
  expect(await fileState(page, field)).toMatchObject({
    status: settledStatus(field, files),
    live: "polite",
  });
  await expectFocus(page, field.id);
}

/**
 * The text of every live region in the input's form group: aria-live polite
 * or assertive and the status and alert roles, which imply them.
 */
const liveRegionTexts = (page, field) =>
  fieldLocator(page, field).evaluate((element) =>
    Array.from(
      element
        .closest(".usa-form-group")
        .querySelectorAll(
          '[aria-live="polite"], [aria-live="assertive"], [role="status"], [role="alert"]',
        ),
      (region) => region.textContent.replace(/\s+/g, " ").trim(),
    ),
  );

describe("default variant", () => {
  test("[FI-L01] Choosing a file sets the polite status to its name without moving focus", async ({
    page,
    openFileInput,
  }) => {
    await pauseClock(page);
    await openFileInput();
    expect((await fileState(page, single)).status).toBe(
      settledStatus(single, []),
    );
    await chooseWithKeyboard(page, single, [report]);
    await expectAnnounced(page, single, [report]);
  });
});

describe("multiple variant", () => {
  test("[FI-L01] Choosing files sets the polite status to their count and names without moving focus", async ({
    page,
    openFileInput,
  }) => {
    await pauseClock(page);
    await openFileInput("multiple");
    expect((await fileState(page, multiple)).status).toBe(
      settledStatus(multiple, []),
    );
    await chooseWithKeyboard(page, multiple, [report, photo]);
    await expectAnnounced(page, multiple, [report, photo]);
  });

  test("[FI-L02] Choosing again replaces the status with the new selection", async ({
    page,
    openFileInput,
  }) => {
    await pauseClock(page);
    await openFileInput("multiple");
    await chooseWithKeyboard(page, multiple, [report, photo]);
    const chooser = await openChooserWith(page, "Space");
    await chooser.setFiles([notes]);
    await page.clock.runFor(statusDelay);
    await expectAnnounced(page, multiple, [notes]);
    expect((await fileState(page, multiple)).heading).toBe(
      selectedHeading([notes]),
    );
  });
});

describe("specific variant", () => {
  /**
   * Scenario: choose report.pdf, let the status settle, then choose
   * photo.png, which the input's accept attribute rejects.
   * Expected: a live region in the input's form group carries the type error
   * and none still names report.pdf.
   */
  test(
    "[FI-L03] A rejected file puts the type error in a live region and drops the old selection",
    { tags: ["FI-REJECTION-STATUS-MISSING"] },
    async ({ page, openFileInput }) => {
      await pauseClock(page);
      await openFileInput("specific");
      await chooseWithKeyboard(page, specific, [report]);
      await expectAnnounced(page, specific, [report]);
      await chooseFiles(page, specific, [photo]);
      await page.clock.runFor(statusDelay);
      expect((await fileState(page, specific)).error).toBe(invalidTypeMessage);
      const regions = await liveRegionTexts(page, specific);
      expect(
        regions.some((text) => text.includes(invalidTypeMessage)),
        `A live region must carry the type error: ${JSON.stringify(regions)}`,
      ).toBe(true);
      expect(
        regions.filter((text) => text.includes(report.name)),
        "Live regions still naming the rejected selection's predecessor",
      ).toEqual([]);
    },
  );
});

describe("test pattern", () => {
  test("[FI-L04] Each input keeps its own status when the other changes", async ({
    page,
    openFileInput,
  }) => {
    await pauseClock(page);
    await openFileInput("test");
    await chooseWithKeyboard(page, single, [report]);
    await chooseWithKeyboard(page, specific, [notes]);
    expect((await fileState(page, single)).status).toBe(
      settledStatus(single, [report]),
    );
    await expectAnnounced(page, specific, [notes]);
  });

  /**
   * Scenario: the specific input rejects photo.png, then report.pdf is chosen
   * in the single input, which has no accept attribute.
   * Expected: the single input announces and shows report.pdf.
   */
  test(
    "[FI-L05] An input announces its selection after the other input rejects a file",
    { tags: ["FI-REJECTION-BLOCKS-OTHER-INPUT"] },
    async ({ page, openFileInput }) => {
      await pauseClock(page);
      await openFileInput("test");
      await chooseFiles(page, specific, [photo]);
      expect((await fileState(page, specific)).error).toBe(invalidTypeMessage);
      await chooseWithKeyboard(page, single, [report]);
      await expectAnnounced(page, single, [report]);
      expect((await fileState(page, single)).heading).toBe(
        selectedHeading([report]),
      );
    },
  );
});
