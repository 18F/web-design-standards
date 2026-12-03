import { expect } from "vitest";
import { normalize, phrase, removePhrases } from "#support/native/speech.mjs";
import { spokenLabel } from "#components/usa-step-indicator/steps.mjs";

/** The page heading and sentinel names around the example. */
const fixtureText = [
  "step indicator test",
  "before step indicators",
  "after step indicators",
];
const afterControl = phrase("after step indicators");
const listRole = phrase("list");
const currentState = phrase("current", "g");
const statusWord = /^(?:not )?completed(?!\S)/;
/** A heading role with its level, as NVDA and VoiceOver speak it. */
const headingRole = /(?<!\S)heading (?:level )?(\d)(?!\S)/g;

const context = (walk) => `Steps: ${JSON.stringify(walk)}`;

/**
 * The words of each cursor action in `walk`, normalized, with the page
 * heading and sentinel names replaced by a marker, up to where the walk
 * reaches the after-control. Actions that speak nothing are dropped.
 * `ended` tells whether the walk reached the after-control.
 */
function cursorActions(walk) {
  const actions = [];
  for (const step of walk) {
    const words = normalize(step.join(" "));
    const end = words.search(afterControl);
    const kept = removePhrases(
      end === -1 ? words : words.slice(0, end),
      fixtureText,
    ).trim();
    if (kept) actions.push(kept);
    if (end !== -1) return { ended: true, actions };
  }
  return { ended: false, actions };
}

/**
 * The words of one screen reader cursor walk from the before-control, up to
 * where it reaches the after-control, normalized, with the page heading and
 * sentinel names replaced by a marker. Each step of `walk` is the phrase log
 * of exactly one cursor action. `ended` tells whether the walk reached the
 * after-control.
 */
export function walkSpeech(walk) {
  const { ended, actions } = cursorActions(walk);
  return { ended, words: actions.join(" ") };
}

/** A step's spoken text as whole words, its status a word apart. */
const stepText = (step) => phrase(spokenLabel(step));

/**
 * A step's spoken text as whole words, its status a word apart or run into
 * the label's last word, as "Personal informationcompleted". Both readers
 * run them together (SI-STATUS-SPACE-MISSING). The label and the status
 * are both still required, in that order.
 */
const joinedStepText = (step) => {
  const label = normalize(step.label);
  const status = normalize(spokenLabel(step).slice(step.label.length));
  return new RegExp(`(?<!\\S)${label}${status && ` ?${status}`}(?!\\S)`);
};

/**
 * Finds each step's spoken text in `words`, in step order: its label, then
 * "completed" or "not completed", or the label alone for the current step.
 * `textOf` gives the pattern for one step's text. `spans` holds where each
 * step's text starts and ends. `missing` is the first step text not found
 * after the one before it.
 */
function stepsInSpeech(words, steps, textOf = stepText) {
  const spans = [];
  for (const step of steps) {
    const from = spans.at(-1)?.end ?? 0;
    const match = textOf(step).exec(words.slice(from));
    if (!match) return { spans, missing: spokenLabel(step) };
    const start = from + match.index;
    spans.push({ start, end: start + match[0].length });
  }
  return { spans, missing: null };
}

/**
 * A list role with its item count, as NVDA ("list with 5 items") and
 * VoiceOver ("list 5 items") speak it.
 */
const listOf = (count) =>
  new RegExp(
    `(?<!\\S)list (?:with )?${count} items(?!\\S)|(?<!\\S)${count} items list(?!\\S)`,
  );

/**
 * Asserts that the walk announces a list with one item per step. Step labels
 * are set aside first, so a label never supplies the list role.
 */
export function expectListAnnounced(walk, steps) {
  const words = removePhrases(
    walkSpeech(walk).words,
    steps.map(({ label }) => label),
  );
  expect(
    words,
    `The screen reader must announce a list of ${steps.length} items. ${context(walk)}`,
  ).toMatch(listOf(steps.length));
}

/**
 * VoiceOver can present a list as a group that the cursor must enter. The
 * last step speaks the list role and no step has read the first label yet.
 */
export function awaitsInteraction(walk, firstLabel) {
  if (phrase(firstLabel).test(walkSpeech(walk).words)) return false;
  return listRole.test(
    removePhrases(normalize((walk.at(-1) ?? []).join(" ")), fixtureText),
  );
}

/**
 * Asserts that the walk reads every step in order, each label followed by
 * "completed" or "not completed" as its status gives, and the current
 * step's label followed by neither.
 */
export function expectStepTextSpoken(walk, steps) {
  const { words } = walkSpeech(walk);
  expect(
    words.replace(/_/g, "").trim().length,
    `Speech must not be empty. ${context(walk)}`,
  ).toBeGreaterThan(0);
  const { spans, missing } = stepsInSpeech(words, steps);
  expect(
    missing,
    `Speech must read every step in order. ${context(walk)}`,
  ).toBe(null);
  const current = steps.findIndex(({ status }) => status === "current");
  expect(
    words.slice(spans[current].end, spans[current + 1]?.start).trim(),
    `The current step must be spoken without a status word. ${context(walk)}`,
  ).not.toMatch(statusWord);
}

/**
 * Asserts that the walk reads every step in order and speaks the word
 * "current" for the current step and for no other. The word belongs to the
 * step whose text the same cursor action speaks, which covers NVDA saying it
 * before the label and VoiceOver after it. A cursor action that speaks the
 * word alone gives it to the step read before it. One that speaks it with
 * two steps' text cannot be attributed, so it counts for neither. Label text
 * never supplies the word. A status may run into its label, as both readers
 * speak it (SI-STATUS-SPACE-MISSING), since the space is the step text
 * check's concern, not this one's.
 */
export function expectCurrentStepAnnounced(walk, steps) {
  const { actions } = cursorActions(walk);
  const words = actions.join(" ");
  const { spans, missing } = stepsInSpeech(words, steps, joinedStepText);
  expect(
    missing,
    `Speech must read every step in order. ${context(walk)}`,
  ).toBe(null);
  let start = 0;
  const ranges = actions.map((action) => {
    const range = { start, end: start + action.length };
    start = range.end + 1;
    return range;
  });
  const inside = (index, range) => index >= range.start && index < range.end;
  const owners = [...words.matchAll(currentState)].flatMap(({ index }) => {
    if (spans.some((span) => inside(index, span))) return [];
    const action = ranges.find((range) => inside(index, range));
    const spoken = spans.flatMap((span, position) =>
      span.start < action.end && span.end > action.start ? [position] : [],
    );
    if (spoken.length) return [spoken];
    const before = spans.findLastIndex(({ end }) => end <= index);
    return [[Math.max(before, 0)]];
  });
  const current = steps.findIndex(({ status }) => status === "current");
  const isCurrent = (positions) =>
    positions.length === 1 && positions[0] === current;
  expect(
    owners.filter(isCurrent).length,
    `Current state words for ${steps[current].label}. ${context(walk)}`,
  ).toBeGreaterThan(0);
  expect(
    owners
      .filter((positions) => !isCurrent(positions))
      .map((positions) =>
        positions.map((position) => steps[position].label).join(" or "),
      ),
    `Current state words for another step. ${context(walk)}`,
  ).toEqual([]);
}

/**
 * Asserts that the walk speaks a level-4 heading role and no other heading
 * level, and that, once the heading role words are set aside, it reads
 * `text`. VoiceOver can read each part of the heading as its own item with
 * the role after it, and NVDA reads the role once before the text.
 */
export function expectHeadingSpoken(walk, text) {
  const { words } = walkSpeech(walk);
  const levels = [...words.matchAll(headingRole)].map(([, level]) => level);
  expect(levels, `Heading levels spoken. ${context(walk)}`).toContain("4");
  expect(
    levels.filter((level) => level !== "4"),
    `Other heading levels spoken. ${context(walk)}`,
  ).toEqual([]);
  expect(
    words.replace(headingRole, " ").replace(/\s+/g, " "),
    `Speech must read the heading text. ${context(walk)}`,
  ).toMatch(phrase(text));
}

/** Asserts that `speech` is not empty and announces `text`. */
export function expectStatusAnnounced(speech, text) {
  const words = normalize(speech.join(" "));
  const heard = `Speech: ${JSON.stringify(speech)}`;
  expect(words.length, `Speech must not be empty. ${heard}`).toBeGreaterThan(0);
  expect(words, `Speech must announce the status. ${heard}`).toMatch(
    phrase(text),
  );
}
