import { normalize, phrase, removePhrases } from "#support/native/speech.mjs";

/**
 * Text on every fixture page around the icon list. It is removed with the
 * item text before looking for an image role, so only the screen reader's own
 * words can supply one. The list role is read by `announcesListWithItems`
 * from `#support/native/speech.mjs`.
 */
const fixtureText = ["before icon lists", "after icon lists", "icon list test"];

const reads = (step, text) => phrase(text).test(normalize(step.join(" ")));

/**
 * The speech that belongs to the one icon list on a page. Each step is the
 * phrase log of exactly one screen reader cursor action, starting from the
 * before-control. The list's speech is every step after any step that reads
 * the before-control, up to the step that reaches the after-control. `visits`
 * counts the steps that read one of `items`, and `read` lists the items in
 * the order they were first read.
 */
export function iconListSpeech(steps, items) {
  const segment = [];
  let ended = false;
  for (const step of steps) {
    if (reads(step, "before icon lists")) {
      segment.length = 0;
      continue;
    }
    if (reads(step, "after icon lists")) {
      ended = true;
      break;
    }
    segment.push(step);
  }
  const read = [];
  for (const step of segment) {
    const words = normalize(step.join(" "));
    const found = items
      .filter((item) => !read.includes(item))
      .map((item) => ({ item, at: words.search(phrase(item)) }))
      .filter(({ at }) => at >= 0)
      .sort((first, second) => first.at - second.at);
    read.push(...found.map(({ item }) => item));
  }
  return {
    entered: segment.length > 0,
    ended,
    visits: segment.filter((step) => items.some((item) => reads(step, item)))
      .length,
    read,
    phrases: segment.flat(),
    segment,
  };
}

/**
 * An image role, as NVDA ("graphic") and VoiceOver ("image") speak it.
 */
const imageRole = /\b(?:image|img|graphic)\b/;

/**
 * Whether a stretch of speech announces an image. Item and fixture text never
 * supplies the word.
 */
export function announcesImage(phrases, items) {
  return imageRole.test(
    removePhrases(normalize(phrases.join(" ")), [...items, ...fixtureText]),
  );
}
