import { normalize, phrase, speaksName } from "#support/native/speech.mjs";
import { sampleHeadings } from "#components/usa-prose/headings.mjs";

/**
 * The sample's heading text, longest first. Matching is by whole words, so
 * "Section of the page" is never read inside "Subsection of the page".
 */
const headingNames = [...new Set(sampleHeadings.map(({ name }) => name))].sort(
  (first, second) => second.length - first.length,
);

/** A heading role with its level, as NVDA and VoiceOver speak it. */
const headingLevel = /(?<!\S)heading level ([1-6])(?!\S)/;

/**
 * The sample headings the screen reader read, in order, one per step. Each
 * step is the phrase log of exactly one screen reader cursor action. NVDA
 * speaks the role before the text ("heading level 2 Section heading") and
 * VoiceOver after it ("Section heading, heading level 2"). The role is
 * removed before the text is matched, so the word "heading" in the role never
 * completes "Page heading" or "Section heading". A heading spoken with no
 * level has level null.
 */
export function spokenHeadings(steps) {
  const headings = [];
  for (const step of steps) {
    const words = normalize(step.join(" "));
    const level = words.match(headingLevel);
    const text = words.replace(headingLevel, "_");
    const name = headingNames.find((candidate) => phrase(candidate).test(text));
    if (name) headings.push({ name, level: level ? Number(level[1]) : null });
  }
  return headings;
}

/** Whether any step reached the button after the example. */
export const reachedEnd = (steps) =>
  steps.some((step) => speaksName(step, "After prose examples"));
