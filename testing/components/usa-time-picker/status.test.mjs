import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import {
  combo,
  expectExposedStatus,
  expectStatusUpdates,
} from "#components/usa-combo-box/assertions.mjs";
import { enterTimePicker } from "#components/usa-time-picker/assertions.mjs";

/**
 * Types into the default time picker so its status region announces the
 * result count, breaks the region with `defect`, then expects the status
 * region check to reject it with `failure`.
 */
async function breakStatus(page, openTimePicker, defect, failure) {
  await openTimePicker("default");
  const widget = combo(page);
  await expectExposedStatus(widget);
  await enterTimePicker(page);
  await page.keyboard.type("1p");
  const status = widget.locator(".usa-combo-box__status");
  expect((await status.textContent()).trim()).toBe("48 results available.");
  await status.evaluate(defect);
  await expect(expectExposedStatus(widget)).rejects.toThrow(failure);
}

describe("default variant", () => {
  test("[TP-L01] Every query reports all 48 times in the existing status region", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectStatusUpdates(page, 0, [
      ["1p", "48 results available.", 48],
      ["zz", "48 results available.", 48],
    ]);
  });
});

describe("limits configuration", () => {
  test("[TP-L01] Every query reports all 33 allowed times in the existing status region", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await expectStatusUpdates(page, 0, [
      ["2:45p", "33 results available.", 33],
      ["8a", "33 results available.", 33],
    ]);
  });
});

/**
 * Scenario: the default time picker reports "48 results available." for
 * "1p", then its status region loses its role, is hidden from assistive
 * technology or has live updates turned off.
 * Expected: the status region check fails for each broken region.
 */
describe(
  "default variant with a broken status region",
  { tags: ["control"] },
  () => {
    test("[TP-L01] A status region without its role fails the status region check", async ({
      page,
      openTimePicker,
    }) => {
      await breakStatus(
        page,
        openTimePicker,
        (element) => element.removeAttribute("role"),
        /Status region role/,
      );
    });

    test("[TP-L01] A status region hidden from assistive technology fails the status region check", async ({
      page,
      openTimePicker,
    }) => {
      await breakStatus(
        page,
        openTimePicker,
        (element) => element.setAttribute("aria-hidden", "true"),
        /Exposed status region count/,
      );
    });

    test("[TP-L01] A status region with live updates off fails the status region check", async ({
      page,
      openTimePicker,
    }) => {
      await breakStatus(
        page,
        openTimePicker,
        (element) => element.setAttribute("aria-live", "off"),
        /Status region aria-live/,
      );
    });
  },
);
