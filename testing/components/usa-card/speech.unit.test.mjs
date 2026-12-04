import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  awaitsInteraction,
  reads,
  speechUntil,
  spokenHeadingLevels,
  spokenImageRole,
  spokenLinkRole,
} from "#components/usa-card/speech.mjs";

const titles = [
  "Card",
  "Card with Media",
  "Media with header first",
  "Inset media",
  "Exdent media",
];
const others = (title) => titles.filter((other) => other !== title);

/**
 * Positive controls for the speech parsers the native card checks rely on.
 * Scenario: NVDA and VoiceOver phrase logs of the default story's first
 * cards, as each reader words them.
 * Expected: the parsers find the list, the card titles, their level 2
 * headings, the image role and the link role.
 */
describe("positive controls", { tags: ["control"] }, () => {
  test("[CD-N01] An NVDA list entry read up to the first card passes the card list check", () => {
    const reading = speechUntil(
      [
        ["list with 5 items", "heading level 2, Card"],
        ["Lorem ipsum dolor sit amet"],
      ],
      "Card",
      others("Card"),
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "list with 5 items",
      "heading level 2, Card",
    ]);
    expect(announcesListWithItems(reading.phrases, 5)).toBe(true);
  });

  test("[CD-N01] A VoiceOver list group entered before the first card passes the card list check", () => {
    const steps = [["list 5 items"]];
    expect(awaitsInteraction(steps, titles)).toBe(true);
    steps.push(["heading level 2, Card"]);
    const reading = speechUntil(steps, "Card", others("Card"));
    expect(reading.reached).toBe(true);
    expect(announcesListWithItems(reading.phrases, 5)).toBe(true);
  });

  test("[CD-N02] Each reader's heading announcement passes the heading level check", () => {
    expect(spokenHeadingLevels(["heading level 2, Card"], "Card")).toEqual([2]);
    expect(
      spokenHeadingLevels(
        ["Card with Media", "heading 2"],
        "Card with Media",
        others("Card with Media"),
      ),
    ).toEqual([2]);
  });

  test("[CD-N02] Each reader's heading for a title that holds a shorter title passes the title check", () => {
    for (const heading of [
      "heading level 2 Card with Media",
      "heading, level 2, Card with Media",
    ]) {
      const reading = speechUntil(
        [
          ["heading level 2 Card"],
          ["Lorem ipsum dolor sit amet"],
          ["link Visit Florida Keys"],
          [heading],
        ],
        "Card with Media",
        others("Card with Media"),
      );
      expect(reading).toMatchObject({ reached: true, step: [heading] });
      expect(
        spokenHeadingLevels(
          reading.step,
          "Card with Media",
          others("Card with Media"),
        ),
      ).toEqual([2]);
    }
  });

  test("[CD-N04] Each reader's image announcement passes the image role check", () => {
    expect(
      spokenImageRole(["graphic A placeholder image"], "A placeholder image"),
    ).toEqual(["image"]);
    expect(
      spokenImageRole(["A placeholder image, image"], "A placeholder image"),
    ).toEqual(["image"]);
  });

  test("[CD-N03] Each reader's link announcement passes the link role check", () => {
    expect(
      spokenLinkRole(["link, Visit Florida Keys"], "Visit Florida Keys"),
    ).toEqual(["link"]);
    expect(
      spokenLinkRole(
        ["Visit Florida Keys, link", "list 5 items"],
        "Visit Florida Keys",
      ),
    ).toEqual(["link"]);
  });
});

/**
 * Negative controls for the same parsers.
 * Scenario: phrase logs that miss a role, borrow it from a title, alt text
 * or fixture text, or name the wrong card.
 * Expected: each parser rejects the speech, so a native check never passes
 * on words the reader did not say about that part of the card.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[CD-N01] A card group read without a list role fails the card list check", () => {
    const reading = speechUntil(
      [["heading level 2, Card"], ["Lorem ipsum dolor sit amet"]],
      "Card",
      others("Card"),
    );
    expect(reading.reached).toBe(true);
    expect(announcesListWithItems(reading.phrases, 5)).toBe(false);
  });

  test("[CD-N01] A title found only in a longer title or the page heading fails the title check", () => {
    expect(reads(["heading level 2, Card with Media"], "Card", titles)).toBe(
      false,
    );
    expect(reads(["heading level 1, Card test"], "Card", titles)).toBe(false);
    expect(
      speechUntil([["Before cards, button"]], "Card", others("Card")),
    ).toMatchObject({ reached: false, step: [] });
  });

  test("[CD-N02] A shorter title or another title read in place of a longer title fails the title check", () => {
    expect(
      reads(
        ["heading level 2 Card"],
        "Card with Media",
        others("Card with Media"),
      ),
    ).toBe(false);
    expect(
      reads(
        ["heading level 2 Media with header first"],
        "Card with Media",
        others("Card with Media"),
      ),
    ).toBe(false);
  });

  test("[CD-N01] A read card title, empty speech or plain text fails the group interaction check", () => {
    expect(
      awaitsInteraction([["list 5 items, heading level 2, Card"]], titles),
    ).toBe(false);
    expect(awaitsInteraction([[]], titles)).toBe(false);
    expect(awaitsInteraction([], titles)).toBe(false);
    expect(awaitsInteraction([["Lorem ipsum dolor sit amet"]], titles)).toBe(
      false,
    );
  });

  test("[CD-N02] A heading of another level fails the heading level check", () => {
    expect(spokenHeadingLevels(["heading level 3, Card"], "Card")).toEqual([3]);
    expect(spokenHeadingLevels(["Card"], "Card")).toEqual([]);
  });

  test("[CD-N02] A heading announcement that names another card fails the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["heading level 2, Card with Media"],
        "Card",
        others("Card"),
      ),
    ).toEqual([]);
  });

  test("[CD-N04] An image role taken from its alt text fails the image role check", () => {
    expect(
      spokenImageRole(["A placeholder image"], "A placeholder image"),
    ).toEqual([]);
  });

  test("[CD-N03] A link read as a button fails the link role check", () => {
    expect(
      spokenLinkRole(["Visit Florida Keys, button"], "Visit Florida Keys"),
    ).toEqual(["button"]);
    expect(
      spokenLinkRole(["Visit Florida Keys"], "Visit Florida Keys"),
    ).toEqual([]);
  });

  test("[CD-N03] A link announcement that runs into a sentinel fails the link role check", () => {
    expect(
      spokenLinkRole(
        ["After cards, button", "link, Visit Florida Keys"],
        "Visit Florida Keys",
      ),
    ).toEqual([]);
  });
});
