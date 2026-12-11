import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  announcesImage,
  iconListSpeech,
} from "#components/usa-icon-list/speech.mjs";

const items = [
  "Wash your hands for 20 seconds with soap",
  "Stay six feet away from others",
  "Avoid large gatherings",
];

/**
 * A negative control for the shared list announcement check
 * (`announcesListWithItems`), fed this page's heading and controls. The list
 * suite holds the check's other controls.
 * Scenario: phrase logs where a count of three follows "Icon list test",
 * "Before icon lists" or "After icon lists", with no list role spoken.
 * Expected: the check fails, because the count must follow the word "list"
 * itself, which none of the page's own text ends in.
 */
describe("list role and item count", { tags: ["control"] }, () => {
  test("[IL-N01] A count of three after the page heading or controls fails the list announcement check", () => {
    expect(
      announcesListWithItems(["heading level 1, Icon list test", "3 items"], 3),
    ).toBe(false);
    expect(announcesListWithItems(["Before icon lists", "3 items"], 3)).toBe(
      false,
    );
    expect(
      announcesListWithItems(["After icon lists, button", "3 items"], 3),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs of the default page, read from the before-control,
 * with items before the before-control, after the after-control or out of
 * order.
 * Expected: only the items read between the two controls count, in the order
 * they were first read.
 */
describe("item attribution", { tags: ["control"] }, () => {
  test("[IL-N02] A log that reads the three items between the controls passes the item reading check", () => {
    const reading = iconListSpeech(
      [
        ["list with 3 items", items[0]],
        [items[1]],
        [items[2]],
        ["out of list", "After icon lists, button"],
      ],
      items,
    );
    expect(reading).toMatchObject({
      entered: true,
      ended: true,
      visits: 3,
      read: items,
    });
    expect(reading.phrases[0]).toBe("list with 3 items");
  });

  test("[IL-N02] An item read before the before-control fails the item reading check", () => {
    const reading = iconListSpeech(
      [[items[0]], ["Before icon lists, button"], [items[1]], [items[2]]],
      items,
    );
    expect(reading).toMatchObject({ visits: 2, read: [items[1], items[2]] });
  });

  test("[IL-N02] An item read after the after-control fails the item reading check", () => {
    const reading = iconListSpeech(
      [[items[0]], [items[1]], ["After icon lists, button"], [items[2]]],
      items,
    );
    expect(reading).toMatchObject({
      ended: true,
      visits: 2,
      read: [items[0], items[1]],
    });
  });

  test("[IL-N02] A log that reads the items out of order fails the item reading check", () => {
    expect(
      iconListSpeech([[items[1]], [items[0]], [items[2]]], items).read,
    ).toEqual([items[1], items[0], items[2]]);
    expect(
      iconListSpeech([[`${items[1]} ${items[0]}`], [items[2]]], items).read,
    ).toEqual([items[1], items[0], items[2]]);
  });

  test("[IL-N02] Speech with no item before the after-control fails the item reading check", () => {
    expect(iconListSpeech([["After icon lists, button"]], items)).toMatchObject(
      { entered: false, ended: true, visits: 0, read: [] },
    );
  });
});

/**
 * Scenario: phrase logs of the default items with and without an image role
 * spoken for an icon.
 * Expected: a spoken image or graphic role fails, and item or page text
 * holding the word never does.
 */
describe("image role", { tags: ["control"] }, () => {
  test("[IL-N02] An icon announced as a graphic or image fails the hidden icon check", () => {
    expect(announcesImage(["graphic", items[0]], items)).toBe(true);
    expect(announcesImage(["image", items[0]], items)).toBe(true);
  });

  test("[IL-N02] Item text with no image role passes the hidden icon check", () => {
    expect(announcesImage(["list with 3 items", ...items], items)).toBe(false);
  });

  test("[IL-N02] Item text holding the word image passes the hidden icon check", () => {
    const imageItem = "Upload an image of your ID";
    expect(announcesImage([imageItem], [imageItem])).toBe(false);
    expect(announcesImage(["graphic", imageItem], [imageItem])).toBe(true);
  });
});
