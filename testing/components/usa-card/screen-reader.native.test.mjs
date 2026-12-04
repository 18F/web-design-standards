import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-card/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { expectEachTabAnnouncesLink } from "#support/native/link-walk.mjs";
import { announcesListWithItems } from "#support/native/speech.mjs";
import { imageAlt, layouts, linkLabel } from "#components/usa-card/cards.mjs";
import {
  awaitsInteraction,
  fixtureText,
  linkRoles,
  speechUntil,
  spokenHeadingLevels,
  spokenImageRole,
} from "#components/usa-card/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the cards show their desktop rows. Safari reaches links through
// the driver's Option+Tab.

/**
 * Screen reader cursor steps from the before-control to a card part: the
 * list, then per card its heading, image, two lines of text and link, with
 * room for entering a list group and a blank step. Two cards at most are
 * read before the part a test looks for.
 */
const maximumSteps = 14;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-card",
});

const titlesOf = (variant) => layouts[variant].map(({ title }) => title);

/** The probe page's three cards share one title, image and link. */
const probe = {
  titles: ["Probe card"],
  image: "Probe image",
  link: "Probe link",
};

// Whether the page has focus, and the position of the focused element among
// the links matching `selector` and its text. Serialized into the browser:
// no references outside the function.
const focusedLink = (selector) => {
  const links = [...document.querySelectorAll(selector)];
  return {
    documentFocused: document.hasFocus(),
    index: links.indexOf(document.activeElement),
    label: document.activeElement.textContent.trim(),
  };
};

/**
 * Moves the screen reader cursor from the before-control until a step reads
 * `text`, or `maximumSteps` pass, entering a VoiceOver list group once when
 * it stops on one. `titles` are the card titles on the page, which no
 * shorter title is found inside. The card group is not focusable, so only
 * the screen reader's own cursor reaches it.
 */
function readTo(text, titles) {
  const others = titles.filter((title) => title !== text);
  return readUntil(reader, (steps) => speechUntil(steps, text, others), {
    limit: maximumSteps,
    awaits: (steps) => awaitsInteraction(steps, titles),
  });
}

/**
 * Reads from the before-control to the first card title `title` and expects
 * a list of `count` items announced on the way. The failure context names
 * the last cursor action and where the screen reader stopped; the messages
 * keep every step.
 */
async function expectListEntry(title, titles, count) {
  const reading = await readTo(title, titles);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have entered a list of ${count} items at "${title}"`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${title}". ${steps}`,
      ).toBe(true);
      expect(
        announcesListWithItems(reading.phrases, count),
        `The screen reader must announce a list of ${count} items. ${steps}`,
      ).toBe(true);
    },
  );
}

/**
 * Reads from the before-control to the card title `title` and expects the
 * step that reads it to call it a level 2 heading, and nothing else.
 */
async function expectLevelTwoHeading(title, titles) {
  const reading = await readTo(title, titles);
  const steps = JSON.stringify(reading.steps);
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce "${title}" as a level 2 heading`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${title}". Steps: ${steps}`,
      ).toBe(true);
      expect(
        spokenHeadingLevels(
          reading.step,
          title,
          titles.filter((other) => other !== title),
        ),
        `Heading levels spoken for "${title}". Steps: ${steps}`,
      ).toEqual([2]);
    },
  );
}

/**
 * Reads from the before-control to the first image, whose alt text is
 * `alt`, and expects the step that reads it to give it an image role.
 */
async function expectImage(alt, titles) {
  const reading = await readTo(alt, titles);
  const steps = JSON.stringify(reading.steps);
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce "${alt}" as an image`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${alt}". Steps: ${steps}`,
      ).toBe(true);
      expect(
        spokenImageRole(reading.step, alt),
        `Image role spoken for "${alt}". Steps: ${steps}`,
      ).toEqual(["image"]);
    },
  );
}

/**
 * Presses Tab from the before-control once per link, expecting each press
 * to focus the next card link with the page focused and to announce `label`
 * with a link role and no button role, through expectEachTabAnnouncesLink.
 */
const expectEachLinkAnnounced = (count, label) =>
  expectEachTabAnnouncesLink(
    reader,
    Array.from({ length: count }, () => label),
    {
      selector: ".usa-card a, li a",
      pageLabels: fixtureText,
      roles: linkRoles,
      focused: focusedLink,
      focus: { documentFocused: true },
    },
  );

const openProbe = (query = "") =>
  reader.open(`${server.url}/native-prerequisite${query}`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces a plain HTML list of cards without USWDS:
 * three list items, each with a level 2 heading, an image, text and a link.
 * If the unmarked probe also loses its list role, the screen reader or
 * browser drops the role for list-style none, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the plain HTML list of cards.
   * Expected: it announces a list of three items before the first card's
   * heading.
   */
  test(
    "[CD-N00] A plain list of cards is announced as a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectListEntry(probe.titles[0], probe.titles, 3);
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the same list styled with list-style none, as .usa-card-group is.
   * Expected: it still announces a list of three items before the first
   * card's heading.
   */
  test(
    "[CD-N00-unmarked] A plain list of cards with list-style none is announced as a list of three items",
    { tags: ["prerequisite", "CD-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await openProbe("?unmarked=1");
      await expectListEntry(probe.titles[0], probe.titles, 3);
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * first plain HTML heading, image and link in turn.
   * Expected: it announces a level 2 heading, an image and a link, the roles
   * the card checks expect.
   */
  test(
    "[CD-N00-roles] A plain heading, image and link are announced with their roles",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLevelTwoHeading(probe.titles[0], probe.titles);
      await openProbe();
      await expectImage(probe.image, probe.titles);
      await openProbe();
      await expectEachLinkAnnounced(1, probe.link);
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the card group, whose five cards show no bullets.
   * Expected: it announces a list of five items before the first card's
   * heading.
   */
  test(
    "[CD-N01] The card group is announced as a list of five items",
    { tags: ["CD-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await open("default");
      await expectListEntry("Card", titlesOf("default"), 5);
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * first card's title, then, from the start again, to the second card's.
   * Expected: each is announced as a level 2 heading.
   */
  test("[CD-N02] Card titles are announced as level 2 headings", async () => {
    for (const title of titlesOf("default").slice(0, 2)) {
      await open("default");
      await expectLevelTwoHeading(title, titlesOf("default"));
    }
  });

  /**
   * Scenario: Tab from the before-control onto each of the five card links.
   * Expected: each press focuses the next card's link and the screen reader
   * announces "Visit Florida Keys" as a link, not as the button it looks
   * like.
   */
  test("[CD-N03] Tab announces each card link's name and link role", async () => {
    await open("default");
    await expectEachLinkAnnounced(layouts.default.length, linkLabel);
  });

  /**
   * Scenario: the screen reader cursor moves from the before-control past
   * the first card to the second card's image.
   * Expected: the image is announced by its alt text with an image role.
   */
  test("[CD-N04] A card image is announced by its alt text as an image", async () => {
    await open("default");
    await expectImage(imageAlt, titlesOf("default"));
  });
});

describe("flag variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * first flag card's title.
   * Expected: it is announced as a level 2 heading.
   */
  test("[CD-N02] The flag card title is announced as a level 2 heading", async () => {
    await open("flag");
    await expectLevelTwoHeading("Default flag", titlesOf("flag"));
  });

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * first flag card's image, which the card shows beside its text.
   * Expected: the image is announced by its alt text with an image role.
   */
  test("[CD-N04] The flag card image is announced by its alt text as an image", async () => {
    await open("flag");
    await expectImage(imageAlt, titlesOf("flag"));
  });
});
