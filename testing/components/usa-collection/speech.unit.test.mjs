import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  awaitsInteraction,
  speechUntilName,
  spokenHeadingLevels,
  spokenImageRole,
  spokenLinkRole,
} from "#components/usa-collection/speech.mjs";

const gears = "Gears of Government President’s Award winners";
const gearsPicture = "Gears of Government Awards - President's Award";

/**
 * Negative controls for the heading and link parsers the native title checks
 * rely on.
 * Scenario: phrase logs that speak a title with and without a heading level
 * and the link role.
 * Expected: a level or role passes only when spoken apart from the title and
 * no other title or alt text is named.
 */
describe("heading level and link role", { tags: ["control"] }, () => {
  test("[CL-N01] Each NVDA and VoiceOver heading link announcement passes the heading and link check", () => {
    const nvda = [`heading level 3, link, ${gears}`];
    const voiceOver = [`link, ${gears}, heading level 3`];
    expect(spokenHeadingLevels(nvda, gears)).toEqual([3]);
    expect(spokenLinkRole(nvda, gears)).toEqual(["link"]);
    expect(spokenHeadingLevels(voiceOver, gears)).toEqual([3]);
    expect(spokenLinkRole(voiceOver, gears)).toEqual(["link"]);
  });

  test("[CL-N01] A title read without a heading level or link role fails the heading and link check", () => {
    expect(spokenHeadingLevels([gears], gears)).toEqual([]);
    expect(spokenLinkRole([`heading level 3, ${gears}`], gears)).toEqual([]);
  });

  test("[CL-N01] A title announced at another level fails the heading level check", () => {
    expect(spokenHeadingLevels([`heading level 2, ${gears}`], gears)).toEqual([
      2,
    ]);
    expect(
      spokenHeadingLevels(
        [`Collection test, heading level 1, heading level 3, ${gears}`],
        gears,
      ),
    ).toEqual([1, 3]);
  });

  test("[CL-N01] A heading level spoken with another title fails the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["heading level 3, The eight principles of mobile-friendliness", gears],
        gears,
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that speak a picture's alt text with and without an
 * image role, or beside its item's title.
 * Expected: the role passes only when spoken apart from the alt text and no
 * title is named in the same step.
 */
describe("image role", { tags: ["control"] }, () => {
  test("[CL-N03] Each NVDA and VoiceOver picture announcement passes the image role check", () => {
    expect(spokenImageRole([`graphic, ${gearsPicture}`], gearsPicture)).toEqual(
      ["image"],
    );
    expect(spokenImageRole([`${gearsPicture}, image`], gearsPicture)).toEqual([
      "image",
    ]);
  });

  test("[CL-N03] Alt text read without an image role fails the image role check", () => {
    expect(spokenImageRole([gearsPicture], gearsPicture)).toEqual([]);
  });

  test("[CL-N03] An image role spoken with the item's title fails the image role check", () => {
    expect(
      spokenImageRole(
        [`graphic, ${gearsPicture}`, `link, ${gears}`],
        gearsPicture,
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: cursor steps that reach a title, read its picture or its
 * description first, or never reach it.
 * Expected: the speech ends at the first step that reads the title itself,
 * so a list announced later is never attributed to it.
 */
describe("title attribution", { tags: ["control"] }, () => {
  test("[CL-N02] A picture or description sharing the title's words fails the title attribution check", () => {
    expect(
      speechUntilName(
        [
          [`list with 3 items, graphic, ${gearsPicture}`],
          [
            "Today, the Administration announces the winners of the Gears of Government President’s Award.",
          ],
        ],
        gears,
      ),
    ).toMatchObject({ reached: false });
  });

  test("[CL-N02] A list announced after the title fails the list announcement check", () => {
    const reading = speechUntilName(
      [
        [`heading level 3, link, ${gears}`],
        ["list 3 items", "By Constance Lu"],
      ],
      gears,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 3)).toBe(false);
  });

  test("[CL-N02] A list announced up to the title passes the list announcement check", () => {
    const reading = speechUntilName(
      [
        ["list 3 items"],
        [`image, ${gearsPicture}`],
        [`heading level 3, link, ${gears}`],
        ["Today, the Administration announces"],
      ],
      gears,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "list 3 items",
      `image, ${gearsPicture}`,
      `heading level 3, link, ${gears}`,
    ]);
    expect(announcesListWithItems(reading.phrases, 3)).toBe(true);
  });

  test("[CL-N02] Speech reading the items as plain text fails the list announcement check", () => {
    const reading = speechUntilName(
      [[`graphic, ${gearsPicture}`], [`heading level 3, link, ${gears}`]],
      gears,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 3)).toBe(false);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver list group, a title, a picture,
 * the fixture heading or empty speech.
 * Expected: only a list reached before any title or picture needs
 * interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[CL-N02] A VoiceOver list group read without a title passes the group interaction check", () => {
    expect(awaitsInteraction([["list 3 items"]])).toBe(true);
  });

  test("[CL-N02] A read title or picture, fixture text or empty speech fails the group interaction check", () => {
    expect(awaitsInteraction([["list 3 items", `link, ${gears}`]])).toBe(false);
    expect(
      awaitsInteraction([["list 3 items", `image, ${gearsPicture}`]]),
    ).toBe(false);
    expect(awaitsInteraction([["Collection test, heading level 1"]])).toBe(
      false,
    );
    expect(awaitsInteraction([[]])).toBe(false);
  });
});
