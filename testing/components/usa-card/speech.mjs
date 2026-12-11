import {
  normalize,
  phrase,
  removePhrases,
  spokenLevelsOfHeading,
  spokenRoleOfLink,
  spokenStates,
} from "#support/native/speech.mjs";

/**
 * Fixture text around the examples: the page heading and the sentinels. Each
 * holds the word "card" or "cards", which no card title may borrow.
 */
export const fixtureText = ["card test", "before cards", "after cards"];

/** Longest first, so "Card with Media" is removed before "Card". */
const longestFirst = (phrases) =>
  [...phrases].sort((first, second) => second.length - first.length);

/**
 * Whether one cursor step reads `text`. The fixture text and every phrase of
 * `others` longer than `text` are removed first, so "Card" is never found
 * inside "Card with Media" or "Card test". Shorter phrases stay, since
 * removing "Card" would also remove "Card with Media".
 */
export function reads(step, text, others = []) {
  const target = normalize(text);
  const words = removePhrases(
    normalize(step.join(" ")),
    longestFirst(
      [...fixtureText, ...others].filter(
        (other) => normalize(other).length > target.length,
      ),
    ),
  );
  return phrase(target).test(words);
}

/**
 * The speech of the cursor steps up to and including the first step that
 * reads `text`, and that step alone. Each step is the phrase log of exactly
 * one screen reader cursor action.
 */
export function speechUntil(steps, text, others = []) {
  const index = steps.findIndex((step) => reads(step, text, others));
  return index === -1
    ? { reached: false, phrases: steps.flat(), step: [] }
    : {
        reached: true,
        phrases: steps.slice(0, index + 1).flat(),
        step: steps[index],
      };
}

/**
 * VoiceOver can present a list as a group that the cursor must enter. The
 * last step announced a list role but read none of the card `titles`.
 */
export function awaitsInteraction(steps, titles) {
  const last = steps.at(-1) ?? [];
  if (titles.some((title) => reads(last, title, titles))) return false;
  const words = removePhrases(
    normalize(last.join(" ")),
    longestFirst([...fixtureText, ...titles]),
  );
  return /\blist\b/.test(words);
}

/**
 * The heading levels speech gives the card title `title`, read as
 * `spokenLevelsOfHeading` reads them: words of the title never count, and
 * speech that also names one of `otherTitles` or the fixture text gives
 * nothing.
 */
export const spokenHeadingLevels = (phrases, title, otherTitles = []) =>
  spokenLevelsOfHeading(phrases, title, [...fixtureText, ...otherTitles]);

/**
 * The image role speech gives the image whose alt text is `alt`: NVDA says
 * "graphic" and VoiceOver "image". The word "image" in the alt text itself
 * never counts.
 */
export const spokenImageRole = (phrases, alt) =>
  spokenStates(phrases, {
    name: alt,
    otherNames: fixtureText,
    states: [["image", /\b(?:image|graphic)\b/]],
  });

/**
 * The roles read for a card link, as `spokenRoleOfLink` takes them. A card
 * link is styled as a button but must still be a link, so the button role is
 * read too and rejected by the tests.
 */
export const linkRoles = [
  ["link", /\blink\b/],
  ["button", /\bbutton\b/],
];

/**
 * The link and button roles speech gives the link `label`, read as
 * `spokenRoleOfLink` reads `linkRoles`; speech that also names the fixture
 * text gives nothing.
 */
export const spokenLinkRole = (phrases, label) =>
  spokenRoleOfLink(phrases, label, fixtureText, linkRoles);
