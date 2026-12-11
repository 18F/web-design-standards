import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import {
  announcementPause,
  countState,
  input,
  settledStatus,
  textarea,
  typeCount,
  waitForLiveRegions,
} from "#components/usa-character-count/count.mjs";

const srStatus = (field) =>
  `.usa-character-count:has(#${field.id}) .usa-character-count__sr-status`;
const visibleStatus = (field) =>
  `.usa-character-count:has(#${field.id}) .usa-character-count__status`;

async function expectInvalidExposed(page, field, invalid) {
  expect(
    (await axProperties(page, `#${field.id}`)).invalid,
    `${field.id} invalid state in the accessibility tree`,
  ).toBe(String(invalid));
}

/**
 * Over the limit, the invalid state USWDS sets with setCustomValidity
 * reaches the accessibility tree, and removing the extra characters clears it.
 */
async function expectInvalidFollowsLimit(page, field) {
  await expectInvalidExposed(page, field, false);
  await typeCount(page, field, field.limit + 1);
  await expectInvalidExposed(page, field, true);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect
    .poll(async () => (await axProperties(page, `#${field.id}`)).invalid)
    .toBe("false");
}

async function expectLive(page, field, politeness) {
  expect(await axProperties(page, srStatus(field))).toMatchObject({
    ignored: false,
    live: politeness,
    relevant: "additions text",
  });
}

/**
 * Screen readers learn about count changes from the live region, not
 * the DOM attribute. The status region is polite in the accessibility tree,
 * turns assertive once the exceeded message arrives and polite again once the
 * field is back under the limit, and the painted count stays out of the tree.
 */
async function expectLiveRegionPoliteness(page, field) {
  await expectLive(page, field, "polite");
  expect((await axProperties(page, visibleStatus(field))).ignored).toBe(true);
  await typeCount(page, field, field.limit + 1);
  await expectLive(page, field, "assertive");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect
    .poll(async () => (await countState(page, field)).screenReader, {
      timeout: announcementPause + 1000,
    })
    .toBe(settledStatus(field, field.limit - 1));
  await expectLive(page, field, "polite");
  expect((await axProperties(page, visibleStatus(field))).ignored).toBe(true);
}

async function openSettled(page, openCharacterCount) {
  await openCharacterCount();
  await waitForLiveRegions(page);
}

describe("text input", () => {
  test("[CC-S06] The accessibility tree marks the field invalid over the limit and valid once fixed", async ({
    page,
    openCharacterCount,
  }) => {
    await openSettled(page, openCharacterCount);
    await expectInvalidFollowsLimit(page, input);
  });

  test("[CC-S07] The accessibility tree exposes the status as polite, assertive over the limit, then polite", async ({
    page,
    openCharacterCount,
  }) => {
    await openSettled(page, openCharacterCount);
    await expectLiveRegionPoliteness(page, input);
  });

  /**
   * Scenario: the over-limit input gets its custom validity cleared, so the
   * accessibility tree reports it valid.
   * Expected: the invalid-state check rejects the field.
   */
  test(
    "[CC-S06] An over-limit field with its validity cleared fails the invalid-state check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openSettled(page, openCharacterCount);
      await typeCount(page, input, input.limit + 1);
      await page
        .locator(`#${input.id}`)
        .evaluate((element) => element.setCustomValidity(""));
      await expect(expectInvalidExposed(page, input, true)).rejects.toThrow(
        "with-hint-input invalid state in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the input's screen-reader status loses aria-live.
   * Expected: the politeness check rejects the status region.
   */
  test(
    "[CC-S07] A status region without aria-live fails the politeness check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openSettled(page, openCharacterCount);
      await page
        .locator(srStatus(input))
        .evaluate((element) => element.removeAttribute("aria-live"));
      await expect(expectLive(page, input, "polite")).rejects.toThrow(/live/);
    },
  );
});

describe("textarea", () => {
  test("[CC-S06] The accessibility tree marks the field invalid over the limit and valid once fixed", async ({
    page,
    openCharacterCount,
  }) => {
    await openSettled(page, openCharacterCount);
    await expectInvalidFollowsLimit(page, textarea);
  });

  test("[CC-S07] The accessibility tree exposes the status as polite, assertive over the limit, then polite", async ({
    page,
    openCharacterCount,
  }) => {
    await openSettled(page, openCharacterCount);
    await expectLiveRegionPoliteness(page, textarea);
  });
});
