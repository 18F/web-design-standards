import { expect } from "vitest";
import {
  contrast,
  expectTabPaintsFieldRing,
  nonTextContrastMinimum,
  solidColors,
} from "#support/color.mjs";
import {
  chooseFiles,
  fieldLocator,
  fileState,
  invalidTypeMessage,
  photo,
  specific,
} from "#components/usa-file-input/files.mjs";

/**
 * Tab from the sentinel paints a complete ring around the input in its
 * computed outline color, and returns that color.
 */
export const expectTabPaintsFocusRing = (page, field) =>
  expectTabPaintsFieldRing(page, field, { previous: "before-file-input" });

/** Rejects `photo` in the specific input and waits for the type error. */
export async function rejectPhoto(page) {
  await chooseFiles(page, specific, [photo]);
  await expect
    .poll(async () => (await fileState(page, specific)).error)
    .toBe(invalidTypeMessage);
}

/** The input's form group, which holds its label, hint and drop target. */
export const groupOf = (page, field) =>
  page.locator(".usa-form-group").filter({ has: fieldLocator(page, field) });

/**
 * The focus ring Tab paints reaches 3:1 against the background around the
 * drop target.
 */
export async function expectRingContrast(page, field) {
  const { background } = await solidColors(
    fieldLocator(page, field).locator(".."),
  );
  const ring = await expectTabPaintsFocusRing(page, field);
  expect(
    contrast(ring, background),
    `${field.id} focus ring contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

/** What the drop target shows about a rejected type besides color. */
const rejectionCues = (page) =>
  groupOf(page, specific).evaluate((group) => {
    const message = group.querySelector(
      ".usa-file-input__accepted-files-message",
    );
    return {
      text: message?.checkVisibility()
        ? message.innerText.replace(/\s+/g, " ").trim()
        : null,
      weight: message ? Number(getComputedStyle(message).fontWeight) : null,
    };
  });

/**
 * A rejected file must show more than the drop target's border color: visible
 * error text appears where there was none, in bold.
 */
export async function expectRejectionNotColorAlone(page) {
  expect(await rejectionCues(page)).toEqual({ text: null, weight: null });
  await rejectPhoto(page);
  const cues = await rejectionCues(page);
  expect(cues.text, "The rejection must show its error as visible text").toBe(
    invalidTypeMessage,
  );
  expect(cues.weight, "The type error must be bold").toBe(700);
}
