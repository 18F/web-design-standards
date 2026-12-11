import { normalize, phrase, removePhrases } from "#support/native/speech.mjs";

/** Fixture text on every tag page: the two buttons and the page heading. */
const fixtureText = ["before tags", "after tags", "tag test"];
/** The after-control's text, which ends the tag's speech. */
const end = phrase("after tags");

/**
 * The speech that belongs to the tag. Each step is the phrase log of exactly
 * one screen reader cursor action from the before-control. The tag's speech
 * is every step before the one that reaches the after-control, plus the words
 * that step speaks before "after tags", in case a reader speaks the tag and
 * the next control together. Fixture text is removed from it, and `phrases`
 * keeps one entry per step that still has words. `ended` says whether the
 * cursor reached the after-control.
 */
export function tagSpeech(steps) {
  const segment = [];
  let ended = false;
  for (const step of steps) {
    const words = normalize(step.join(" "));
    const reached = end.exec(words);
    if (reached) {
      ended = true;
      const before = words.slice(0, reached.index).trim();
      if (before) segment.push([before]);
      break;
    }
    segment.push(step);
  }
  const phrases = segment
    .map((step) => removePhrases(normalize(step.join(" ")), fixtureText))
    .filter(Boolean);
  return { ended, phrases };
}
