import { describe, expect, test } from "vitest";
import { fileConcern, parseCheckId, titleCheckIds } from "./check-ids.mjs";

describe("titleCheckIds", () => {
  test("Returns every leading bracketed ID and ignores later ones", () => {
    expect(titleCheckIds("[CB-K02][CB-V08] Tab moves [CB-K03]")).toEqual([
      "CB-K02",
      "CB-V08",
    ]);
  });
});

describe("parseCheckId", () => {
  test("Splits an ID into prefix, letter, number and suffix", () => {
    expect(parseCheckId("RB-V04-disabled-tile")).toEqual({
      prefix: "RB",
      letter: "V",
      number: "04",
      suffix: "disabled-tile",
      base: "RB-V04",
    });
  });

  test("Rejects an unknown letter, a three-letter prefix, one digit or an uppercase suffix", () => {
    expect(
      ["CB-X01", "CBX-K01", "CB-K1", "CB-K01-Disabled", "CB-K01-"].map(
        parseCheckId,
      ),
    ).toEqual([null, null, null, null, null]);
  });
});

describe("fileConcern", () => {
  test("Takes the longest concern the file name starts with", () => {
    expect(
      [
        "testing/components/usa-header/screen-reader-prerequisite.test.mjs",
        "testing/components/usa-list/screen-reader.native.test.mjs",
        "testing/components/usa-modal/text-zoom.firefox.test.mjs",
        "testing/components/usa-modal/visual-focus-obscured.test.mjs",
        "testing/components/usa-radio/tap-cancellation.chromium-touch.test.mjs",
      ].map(fileConcern),
    ).toEqual(["screen-reader", "screen-reader", "text-zoom", "visual", "tap"]);
  });

  test("Returns null for a file named for no concern", () => {
    expect(
      [
        "testing/components/usa-radio/integration.test.mjs",
        "testing/components/usa-modal/text.test.mjs",
        "testing/components/usa-button/axes.test.mjs",
      ].map(fileConcern),
    ).toEqual([null, null, null]);
  });
});
