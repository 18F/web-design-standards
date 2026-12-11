import {
  normalize,
  phrase,
  removePhrases,
  spokenLevelsOfHeading,
  spokenStates,
} from "#support/native/speech.mjs";

/**
 * Every title and alt text the native tests read, longest first so a step
 * that reads "Gears of Government Awards - President's Award" is never taken
 * for another name. A picture's alt text and its item's title share words, so
 * each is matched as a whole phrase.
 */
const names = [
  "gears of government presidents award winners",
  "gears of government awards presidents award",
  "the eight principles of mobile friendliness",
  "probe picture 1",
  "probe picture 2",
  "probe picture 3",
  "probe title 1",
  "probe title 2",
  "probe title 3",
];
/**
 * Fixture text around the examples. None of it holds a role word today; it
 * is removed so a heading, sentinel or sticky header renamed later can never
 * supply one.
 */
const fixtureText = [
  "collection test",
  "before collections",
  "after collections",
  "latest updates",
];

/** The titles and alt texts one cursor step speaks, as normalized words. */
function namesRead(step) {
  let words = normalize(step.join(" "));
  const read = [];
  for (const name of names) {
    if (phrase(name).test(words)) read.push(name);
    words = removePhrases(words, [name]);
  }
  return read;
}

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the title or alt text `name`. Each step is the phrase log of exactly
 * one screen reader cursor action.
 */
export function speechUntilName(steps, name) {
  const index = steps.findIndex((step) =>
    namesRead(step).includes(normalize(name)),
  );
  return index === -1
    ? { reached: false, phrases: steps.flat() }
    : { reached: true, phrases: steps.slice(0, index + 1).flat() };
}

/**
 * VoiceOver can present a list as a group that the cursor must enter. The
 * last step announced a list role but read no title or alt text.
 */
export function awaitsInteraction(steps) {
  const last = steps.at(-1) ?? [];
  if (namesRead(last).length) return false;
  return /\blist\b/.test(removePhrases(normalize(last.join(" ")), fixtureText));
}

/**
 * The heading levels speech gives the title `name`, read as
 * `spokenLevelsOfHeading` reads them: NVDA and VoiceOver say "heading level
 * 3". Every level spoken is returned, so speech that names two headings is
 * rejected rather than read as level 3, and speech that also names another
 * title or alt text gives nothing.
 */
export const spokenHeadingLevels = (phrases, name) =>
  spokenLevelsOfHeading(phrases, name, names);

/**
 * Whether speech calls the title `name` a link, read as `spokenStates` reads
 * it: speech that also names another title or alt text gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: names,
    states: [["link", /\blink\b/]],
  });

/**
 * Whether speech calls the picture with alt text `name` an image, as NVDA
 * ("graphic") and VoiceOver ("image") do. Speech that also names another
 * title or alt text gives nothing.
 */
export const spokenImageRole = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: names,
    states: [["image", /\b(?:graphic|image)\b/]],
  });
