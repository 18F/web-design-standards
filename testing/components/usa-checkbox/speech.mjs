import { normalize, spokenStates } from "#support/native/speech.mjs";
import { names } from "#components/usa-checkbox/example.mjs";

const checkedStates = [
  ["mixed", /\b(?:partially checked|half checked|mixed)\b/],
  ["unchecked", /\b(?:not checked|not selected|unchecked|unselected)\b/],
  ["checked", /\b(?:checked|selected)\b/],
];

/**
 * A capture may contain more than one control. In that case, an isolated
 * state word cannot be attributed safely to the focused checkbox.
 */
export const spokenState = (phrases, label) =>
  spokenStates(phrases, {
    name: label,
    otherNames: names,
    states: checkedStates,
  });

/**
 * Each entry is the speech from exactly one reader cursor action. NVDA can
 * separate a control's role/state and label into two adjacent browse lines.
 * Never attribute state from a different control or across intervening content.
 */
export function firstCheckboxSpeech(steps) {
  let pendingControl;
  for (const speech of steps) {
    const words = normalize(speech.join(" "));
    const hasRole = /\bcheck\s*box\b/.test(words);
    const hasName = words.includes("sojourner truth");
    if (pendingControl) {
      if (hasRole || !/^sojourner truth(?:[\s,.:]|$)/.test(words)) {
        throw new Error(
          `Checkbox role/state was not followed by its label: ${JSON.stringify(steps)}`,
        );
      }
      return [...pendingControl, ...speech];
    }
    if (hasRole && hasName) return speech;
    if (
      /\b(?:frederick douglass|booker t washington|george washington carver)\b/.test(
        words,
      ) ||
      (hasName && !hasRole)
    ) {
      throw new Error(
        `Reader crossed the expected checkbox without its name and role: ${JSON.stringify(steps)}`,
      );
    }
    if (hasRole) pendingControl = speech;
  }
  return undefined;
}
