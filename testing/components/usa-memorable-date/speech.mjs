import { expect } from "vitest";
import {
  normalize,
  phrase,
  spokenEditRole,
  unavailable,
} from "#support/native/speech.mjs";
import {
  fields,
  groupHint,
  legend,
  month,
} from "#components/usa-memorable-date/date.mjs";

/**
 * The role of a closed select, as readers speak it: NVDA says "combo box" and
 * VoiceOver "pop up button". Normalized speech has no hyphen.
 */
export const spokenSelectRole = /\b(?:combo ?box|pop ?up button)\b/;

const speechContext = (phrases) => `Speech: ${JSON.stringify(phrases)}`;

/**
 * One capture names `field` by its label, with its role (a select role for
 * the month, an edit role for the day and year) and its own hint, and does
 * not speak the visible group hint, which is aria-hidden so its parts are
 * read once, from each field. `disabled` speech has an unavailable state;
 * other speech has none. Readers speak the hints' punctuation differently, or
 * not at all, so texts are compared as letters and digits only.
 */
export function expectFieldSpeech(phrases, field, { disabled = false } = {}) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  const words = normalize(phrases.join(" "));
  expect(words, `${context} must name the field "${field.label}"`).toMatch(
    phrase(field.label),
  );
  if (field === month)
    expect(words, `${context} must speak a select role`).toMatch(
      spokenSelectRole,
    );
  else
    expect(words, `${context} must speak an edit role`).toMatch(spokenEditRole);
  expect(words, `${context} must speak the field hint`).toMatch(
    phrase(field.hint),
  );
  expect(words, `${context} must not speak the visible group hint`).not.toMatch(
    phrase(groupHint),
  );
  if (disabled)
    expect(words, `${context} must speak an unavailable state`).toMatch(
      unavailable,
    );
  else
    expect(words, `${context} must not speak an unavailable state`).not.toMatch(
      unavailable,
    );
}

/**
 * The speech of the cursor `steps` from the first step that speaks the Month
 * label through the first step at or after it that speaks a select role,
 * flattened, or undefined while the steps have not reached the month field.
 * Each step is the phrase log of one cursor action. VoiceOver speaks the
 * label and the pop up button as one item; NVDA's browse mode reads the
 * visible label, the hidden hint and the select as three lines and does not
 * repeat the select's name, so the label and the role can be steps apart. A
 * step that names another field or speaks an edit role in between ends the
 * search, so a role is never attributed across another control.
 */
export function monthFieldSpeech(steps) {
  const otherField = new RegExp(
    fields
      .filter((field) => field !== month)
      .map((field) => phrase(field.label).source)
      .join("|"),
  );
  let labelStep = -1;
  for (const [index, speech] of steps.entries()) {
    const words = normalize(speech.join(" "));
    if (labelStep === -1) {
      if (!phrase(month.label).test(words)) continue;
      labelStep = index;
    } else if (otherField.test(words) || spokenEditRole.test(words)) {
      return undefined;
    }
    if (spokenSelectRole.test(words))
      return steps.slice(labelStep, index + 1).flat();
  }
  return undefined;
}

/**
 * Speech read with the reader cursor from the sentinel into the example
 * speaks the legend as a group before the Month label, and never the visible
 * group hint.
 */
export function expectLegendBeforeMonth(phrases) {
  const context = speechContext(phrases);
  const words = normalize(phrases.join(" "));
  expect(words, `${context} must speak the legend`).toMatch(phrase(legend));
  expect(words, `${context} must speak a group`).toMatch(/\bgroup(?:ing)?\b/);
  expect(
    words.search(phrase(legend)),
    `${context} must speak the legend before "${month.label}"`,
  ).toBeLessThan(words.search(phrase(month.label)));
  expect(words, `${context} must not speak the visible group hint`).not.toMatch(
    phrase(groupHint),
  );
}
