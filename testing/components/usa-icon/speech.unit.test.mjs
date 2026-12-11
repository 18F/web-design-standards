import { describe, expect, test } from "vitest";
import {
  expectIconControlSpeech,
  expectImageSpeech,
  expectSilentIcons,
  imageSpeech,
  paragraphSpeech,
} from "#components/usa-icon/speech.mjs";

const otherImages = ["Email", "Address", "Approved"];
const expectPhoneImage = (phrases) =>
  expectImageSpeech(phrases, "Phone", otherImages);
const sizesText = "An icon relative to font size";
const expectSilentWalk = (steps) =>
  expectSilentIcons(paragraphSpeech(steps, sizesText), sizesText, 2);
const expectCloseButton = (phrase) =>
  expectIconControlSpeech([phrase], "Close this window", "button", [
    "Account settings",
  ]);

/**
 * Negative controls for the speech parser the native image checks rely on.
 * Scenario: phrase logs for the Phone icon with and without its name and
 * the image role, alone and beside another image's name.
 * Expected: only the Phone name spoken with an image role of its own passes.
 */
describe("announced image name and role", { tags: ["control"] }, () => {
  test("[IC-N02] The Phone image phrase passes the image speech check", () => {
    expectPhoneImage(["Phone, image"]);
  });

  test("[IC-N02] A graphic role spoken before the name and text passes the image speech check", () => {
    expectPhoneImage(["graphic Phone 1-800-555-0100"]);
  });

  test("[IC-N02] Empty speech fails the image speech check", () => {
    expect(() => expectPhoneImage([])).toThrow(/Speech: \[\]/);
  });

  test("[IC-N02] Speech without the name fails the image speech check", () => {
    expect(() => expectPhoneImage(["image, 1-800-555-0100"])).toThrow(
      /The speech must name Phone/,
    );
  });

  test("[IC-N02] Speech without an image role fails the image speech check", () => {
    expect(() => expectPhoneImage(["Phone 1-800-555-0100"])).toThrow(
      /The speech must announce an image role/,
    );
  });

  test("[IC-N02] Speech that crosses into another image fails the image speech check", () => {
    expect(() => expectPhoneImage(["Phone, Email, image"])).toThrow(
      /Other images named/,
    );
  });

  test("[IC-N02] A role taken from an image name fails the image speech check", () => {
    expect(() => expectImageSpeech(["Probe image"], "Probe image")).toThrow(
      /The speech must announce an image role/,
    );
  });
});

/**
 * Scenario: browse walks whose image role and name fall in one step or in
 * neighboring steps.
 * Expected: the image speech joins only a role-only step directly before
 * the name, so a role from a step naming another image never counts.
 */
describe("image speech in a browse walk", { tags: ["control"] }, () => {
  test("[IC-N02] A role-only step before the name passes the image speech check", () => {
    expectPhoneImage(
      imageSpeech([["Before icons"], ["image"], ["Phone"]], "Phone"),
    );
  });

  test("[IC-N02] A role from a step naming another image fails the image speech check", () => {
    expect(() =>
      expectPhoneImage(imageSpeech([["Email, image"], ["Phone"]], "Phone")),
    ).toThrow(/The speech must announce an image role/);
  });

  test("[IC-N02] A walk that never names the image fails the image speech check", () => {
    expect(() =>
      expectPhoneImage(imageSpeech([["Email, image"]], "Phone")),
    ).toThrow(/Speech: \[\]/);
  });
});

/**
 * Negative controls for the speech parser the native hidden icon check
 * relies on.
 * Scenario: browse walks through the sizes story's two paragraphs, with and
 * without an image role and the table after them.
 * Expected: only a walk that reads both paragraphs, reaches the table and
 * announces no image passes.
 */
describe("silent decorative icons", { tags: ["control"] }, () => {
  test("[IC-N01] A walk through both paragraphs up to the table passes the silent icon check", () => {
    expectSilentWalk([
      [sizesText],
      [sizesText],
      ["table with 8 rows and 4 columns Modifier"],
    ]);
  });

  test("[IC-N01] A paragraph read in two steps passes the silent icon check", () => {
    expectSilentWalk([
      ["An icon relative to font"],
      ["size"],
      [sizesText],
      ["Modifier, column 1 of 4"],
    ]);
  });

  test("[IC-N01] An image role beside the text fails the silent icon check", () => {
    expect(() =>
      expectSilentWalk([
        [`${sizesText}, image`],
        [sizesText],
        ["table with 8 rows and 4 columns"],
      ]),
    ).toThrow(/The speech must announce no image/);
  });

  test("[IC-N01] A graphic role on its own step fails the silent icon check", () => {
    expect(() =>
      expectSilentWalk([
        [sizesText],
        ["graphic"],
        [sizesText],
        ["After icons"],
      ]),
    ).toThrow(/The speech must announce no image/);
  });

  test("[IC-N01] A walk that stops before the table fails the silent icon check", () => {
    expect(() => expectSilentWalk([[sizesText], [sizesText]])).toThrow(
      /The walk must pass the paragraphs/,
    );
  });

  test("[IC-N01] A walk that reads one paragraph fails the silent icon check", () => {
    expect(() =>
      expectSilentWalk([[sizesText], ["table with 8 rows and 4 columns"]]),
    ).toThrow(/Paragraphs read/);
  });
});

/**
 * Negative controls for the speech parser the native icon-only control
 * checks rely on.
 * Scenario: phrase logs for the close button and the settings link with and
 * without their names, roles, an unavailable state and an image role.
 * Expected: only the control's own name and role, with no unavailable state,
 * no image role and no other control's name, passes.
 */
describe("announced icon-only button and link", { tags: ["control"] }, () => {
  test("[IC-N03] The close button phrase passes the icon control speech check", () => {
    expectCloseButton("Close this window, button");
  });

  test("[IC-N03] A link role spoken before the text passes the icon control speech check", () => {
    expectIconControlSpeech(
      ["link, Account settings"],
      "Account settings",
      "link",
      ["Close this window"],
    );
  });

  test("[IC-N03] Empty speech fails the icon control speech check", () => {
    expect(() =>
      expectIconControlSpeech([], "Close this window", "button"),
    ).toThrow(/Speech: \[\]/);
  });

  test("[IC-N03] Speech without the name fails the icon control speech check", () => {
    expect(() => expectCloseButton("button")).toThrow(
      /The speech must name Close this window/,
    );
  });

  test("[IC-N03] Speech without a button role fails the icon control speech check", () => {
    expect(() => expectCloseButton("Close this window")).toThrow(
      /The speech must announce a button role/,
    );
  });

  test("[IC-N03] A link role for a button fails the icon control speech check", () => {
    expect(() => expectCloseButton("Close this window, button, link")).toThrow(
      /The speech must not announce a link role/,
    );
  });

  test("[IC-N03] Unavailable speech for the enabled close button fails the icon control speech check", () => {
    expect(() =>
      expectCloseButton("Close this window, button, dimmed"),
    ).toThrow(/The speech must not announce unavailable/);
  });

  test("[IC-N03] An image role in a button's speech fails the icon control speech check", () => {
    expect(() =>
      expectCloseButton("Close this window, button, graphic"),
    ).toThrow(/The speech must announce no image/);
  });

  test("[IC-N03] Speech that names the other control fails the icon control speech check", () => {
    expect(() =>
      expectCloseButton("Close this window, button, Account settings, link"),
    ).toThrow(/Other controls named/);
  });
});
