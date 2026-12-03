import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import {
  combo,
  enterCombo,
  expectExposedStatus,
  expectStatusUpdates,
} from "#components/usa-combo-box/assertions.mjs";

const kiwiQueries = [
  ["ki", "1 result available.", 1],
  ["zz", "No results.", 0],
];

/**
 * Types into the default combo box so its status region announces a result,
 * breaks the region with `defect`, then expects the status region check to
 * reject it with `failure`.
 */
async function breakStatus(page, openComboBox, defect, failure) {
  await openComboBox("default");
  const widget = combo(page);
  await expectExposedStatus(widget);
  await enterCombo(page);
  await page.keyboard.type("ki");
  const status = widget.locator(".usa-combo-box__status");
  expect((await status.textContent()).trim()).toBe("1 result available.");
  await status.evaluate(defect);
  await expect(expectExposedStatus(widget)).rejects.toThrow(failure);
}

describe("default variant", () => {
  test("[CX-L01] Result counts update the existing status region without moving focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await expectStatusUpdates(page, 0, kiwiQueries);
  });
});

describe("preset configuration", () => {
  test("[CX-L01] Result counts update the existing status region without moving focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("preset");
    await expectStatusUpdates(page, 0, kiwiQueries);
  });
});

describe("multiple variant", () => {
  test("[CX-L01] Each of the four combo boxes updates its own status region without moving focus", async ({
    page,
    openComboBox,
  }) => {
    for (let index = 0; index < 4; index += 1) {
      await openComboBox("multiple");
      await expectStatusUpdates(page, index, kiwiQueries);
    }
  });
});

describe("custom filter configuration", () => {
  test("[CX-L01] Result counts update the existing status region without moving focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("custom-filter");
    await expectStatusUpdates(page, 0, kiwiQueries);
  });
});

describe("no-filtering configuration", () => {
  test("[CX-L01] Every query reports all 64 results in the existing status region", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("no-filtering");
    await expectStatusUpdates(page, 0, [
      ["oo", "64 results available.", 64],
      ["zz", "64 results available.", 64],
    ]);
  });
});

describe("diacritics configuration", () => {
  test("[CX-L01] An accented query updates the existing status region without moving focus", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("diacritics");
    await expectStatusUpdates(page, 0, [
      ["aça", "1 result available.", 1],
      ["zz", "No results.", 0],
    ]);
  });
});

/**
 * Scenario: the default combo box reports "1 result available." for "ki",
 * then its status region loses its role, is hidden from assistive technology
 * or has live updates turned off.
 * Expected: the status region check fails for each broken region.
 */
describe(
  "default variant with a broken status region",
  { tags: ["control"] },
  () => {
    test("[CX-L01] A status region without its role fails the status region check", async ({
      page,
      openComboBox,
    }) => {
      await breakStatus(
        page,
        openComboBox,
        (element) => element.removeAttribute("role"),
        /Status region role/,
      );
    });

    test("[CX-L01] A status region hidden from assistive technology fails the status region check", async ({
      page,
      openComboBox,
    }) => {
      await breakStatus(
        page,
        openComboBox,
        (element) => element.setAttribute("aria-hidden", "true"),
        /Exposed status region count/,
      );
    });

    test("[CX-L01] A status region with live updates off fails the status region check", async ({
      page,
      openComboBox,
    }) => {
      await breakStatus(
        page,
        openComboBox,
        (element) => element.setAttribute("aria-live", "off"),
        /Status region aria-live/,
      );
    });
  },
);
