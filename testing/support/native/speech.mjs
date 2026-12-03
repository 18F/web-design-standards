import { expect } from "vitest";

// Speech parsing and speech checks shared by the native screen reader suites.
// Each suite keeps only its own names, roles and state words, and passes them
// in: the combobox check, for one, takes its label from the caller.

// Readers speak punctuation differently, or not at all, so only letters and
// digits count. Apostrophes are dropped rather than spaced, so "you've" stays
// one word. Accented letters are letters: "Açaí" never becomes "a a". NVDA
// speaks a digit that follows a letter as its own word, so "A1B 2C3" is heard
// as "A 1B 2C 3": the same split is made here, so a hint's example matches
// in each reader's phrasing. A digit before a letter is left alone, as NVDA
// leaves "1B" and "5th".
export const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/(?<=\p{L})(?=\p{N})/gu, " ")
    .trim();

// Matches `value` as whole words of normalized speech, so a failure prints the
// expected phrase rather than an index. Normalized words are separated by
// single spaces; `\b` would split a word at an accented letter.
export function phrase(value, flags) {
  const words = normalize(value);
  if (!words)
    throw new Error(`No letters or digits to match: ${JSON.stringify(value)}`);
  return new RegExp(`(?<!\\S)${words}(?!\\S)`, flags);
}

// Replaces each of `phrases`, in order and as whole words, with a marker in
// the normalized speech `words`, so the words around a removed phrase never
// join up into a phrase nobody spoke. Pass longer phrases first when one
// contains another.
export const removePhrases = (words, phrases) =>
  phrases.reduce(
    (remaining, removed) => remaining.replace(phrase(removed, "g"), "_"),
    words,
  );

// True when `phrases` speak `name` as whole words.
export const speaksName = (phrases, name) =>
  phrase(name).test(normalize(phrases.join(" ")));

// VoiceOver reports where the insertion point sits when it lands in a filled
// text field, as "Insertion on word: 4111, between characters: and". The
// report repeats the word at the insertion point rather than reading the field
// again. Nothing after its "and" is removed, so a following word is kept.
const insertionPointReport =
  /\binsertion on word:.*?,\s*between characters:\s*(?:\S\s+)?and\b/giu;

// How many times `phrases` speak `value` as whole words, leaving out VoiceOver's
// insertion point reports.
export const timesSpoken = (phrases, value) =>
  normalize(
    phrases.map((text) => text.replace(insertionPointReport, " ")).join(" "),
  ).match(phrase(value, "g"))?.length ?? 0;

// The prefix of a failure message that prints the capture `phrases`.
export const speechContext = (phrases) => `Speech: ${JSON.stringify(phrases)}`;

// The normalized words of one capture, which must be a non-empty list of text.
export function wordsFrom(phrases) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  expect(
    phrases.every((item) => typeof item === "string"),
    `${context} must hold only text`,
  ).toBe(true);
  const words = normalize(phrases.join(" "));
  expect(words.length, `${context} must not be empty`).toBeGreaterThan(0);
  return words;
}

// A disclosure's state, as NVDA and VoiceOver speak it.
export const expandedStates = [
  ["collapsed", /\b(?:collapsed|not expanded)\b/],
  ["expanded", /\bexpanded\b/],
];

// The words NVDA and VoiceOver use for a disabled or aria-disabled control.
export const unavailable = /\b(?:unavailable|dimmed|disabled)\b/;

// The states in `states`, pairs of state and pattern, that `phrases` speak for
// the control called `name`. State words are read only after removing the
// name, so a name such as "Expanded view" never supplies a state. A capture
// that also names one of `otherNames` cannot be attributed safely and gives no
// state. Each pattern's words are removed once read, so list "not checked"
// before "checked". Conflicting states are all returned, so tests reject
// ambiguous speech instead of choosing a passing state.
export function spokenStates(phrases, { name, otherNames = [], states }) {
  const target = normalize(name);
  let words = normalize(phrases.join(" "));
  // Longest first, so "current section" is never taken for "section".
  const names = [...new Set([target, ...otherNames.map(normalize)])].sort(
    (first, second) => second.length - first.length,
  );
  for (const control of names) {
    if (control !== target && phrase(control).test(words)) return [];
    words = words.replace(phrase(control, "g"), "");
  }
  const spoken = [];
  for (const [state, pattern] of states) {
    const everywhere = new RegExp(pattern.source, "g");
    if (everywhere.test(words)) spoken.push(state);
    words = words.replace(everywhere, "");
  }
  return spoken;
}

// The expanded states `phrases` speak for the disclosure called `name`, read
// as `spokenStates` reads them: speech that also names one of `otherNames`
// gives no state.
export const spokenExpandedState = (phrases, name, otherNames) =>
  spokenStates(phrases, { name, otherNames, states: expandedStates });

// The edit role of a text field, as NVDA and VoiceOver speak it: NVDA says
// "edit"; VoiceOver says "edit text", "text field" or "text entry area".
export const spokenEditRole = /\b(?:edit|text field|text entry area)\b/;

// True when `phrases` speak the edit role of a text field.
export const speaksEditRole = (phrases) =>
  spokenEditRole.test(normalize(phrases.join(" ")));

// The combobox role in normalized speech: "combo box" or "combobox".
const comboboxRole = /\bcombo[ -]?box\b/;

// One capture of the combobox labelled `label` names the label, speaks the
// combobox role, speaks `value` and `description` when given and the
// `expanded` state when it is true or false, and speaks an unavailable state
// exactly when `disabled`. Each capture holds the speech of one reader
// command. DOM focus and value are checked separately, so speech cannot
// borrow a value from an earlier command.
export function expectComboboxSpeech(
  phrases,
  { label, value, expanded, disabled = false, description },
) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must name the label`).toContain(normalize(label));
  expect(words, `${context} must speak the combo box role`).toMatch(
    comboboxRole,
  );
  if (value !== undefined)
    expect(words, `${context} must speak the value`).toContain(
      normalize(value),
    );
  if (expanded === true) {
    expect(words, `${context} must speak the expanded state`).toMatch(
      /\b(?:expanded|open)\b/,
    );
    expect(words, `${context} must not speak the collapsed state`).not.toMatch(
      /\b(?:collapsed|closed)\b/,
    );
  }
  if (expanded === false) {
    expect(words, `${context} must speak the collapsed state`).toMatch(
      /\b(?:collapsed|closed)\b/,
    );
    // "Open" can appear in usage hints, so only "expanded" contradicts.
    expect(words, `${context} must not speak the expanded state`).not.toMatch(
      /\bexpanded\b/,
    );
  }
  if (disabled)
    expect(words, `${context} must speak an unavailable state`).toMatch(
      unavailable,
    );
  else
    expect(words, `${context} must not speak an unavailable state`).not.toMatch(
      unavailable,
    );
  if (description)
    expect(words, `${context} must speak the description`).toContain(
      normalize(description),
    );
}

// A list role with its item count `count`, as NVDA ("list with 3 items") and
// VoiceOver ("list 3 items") speak it.
const listOf = (count) =>
  new RegExp(`\\blist (?:with )?${count} items\\b|\\b${count} items list\\b`);

// Whether `phrases` announce a list of `count` items. Each phrase in `exclude`,
// such as a heading, item or fixture text that contains the word "list", is
// removed first, so it never supplies the list role. Nothing else is removed,
// so a caller must exclude, or keep out of its page, any other "list".
export function announcesListWithItems(phrases, count, { exclude = [] } = {}) {
  const words = removePhrases(normalize(phrases.join(" ")), exclude);
  return listOf(count).test(words);
}

// VoiceOver can present a list as a group that the cursor must enter. True
// when one example's reading, `{ entered, ended, visits, segment }`, has reached
// something after the example's heading but none of its items yet: `entered`
// once the heading was read, `ended` once the next example was, `visits` the
// steps that read an item and `segment` the steps in between.
export function segmentAwaitsInteraction({ entered, ended, visits, segment }) {
  return (
    entered &&
    !ended &&
    visits === 0 &&
    segment.length > 0 &&
    segment.at(-1).some((spoken) => spoken.trim())
  );
}

// The link labels one cursor step `step` speaks, as normalized words. `labels`
// are every link label on the page, normalized and longest first, and each is
// removed once looked for, so a label is never read inside a longer one.
function linksRead(step, labels) {
  let words = normalize(step.join(" "));
  const read = [];
  for (const label of labels) {
    if (phrase(label).test(words)) read.push(label);
    words = removePhrases(words, [label]);
  }
  return read;
}

// The speech of the cursor `steps` up to and including the first step that
// reads the link `label`, or all of it, with `reached` false, when none does.
// Each step is the phrase log of exactly one screen reader cursor action.
// `labels` are as linksRead takes them.
export function speechThroughLink(steps, label, labels) {
  const index = steps.findIndex((step) =>
    linksRead(step, labels).includes(normalize(label)),
  );
  return index === -1
    ? { reached: false, phrases: steps.flat() }
    : { reached: true, phrases: steps.slice(0, index + 1).flat() };
}

// The speech of the cursor `steps` up to and including the first step that
// reads `text` as whole words, with that step alone as `step`, or all of it,
// with `reached` false and an empty `step`, when none does. Each phrase in
// `removed`, such as fixture text that contains `text`, is removed from each
// step first. Each step is the phrase log of exactly one screen reader cursor
// action.
export function speechThroughText(steps, text, { removed = [] } = {}) {
  const target = phrase(text);
  const index = steps.findIndex((step) =>
    target.test(removePhrases(normalize(step.join(" ")), removed)),
  );
  return index === -1
    ? { reached: false, phrases: steps.flat(), step: [] }
    : {
        reached: true,
        phrases: steps.slice(0, index + 1).flat(),
        step: steps[index],
      };
}

// VoiceOver can present a landmark, a region or a list as a group that the
// cursor must enter. True when the last of `steps` speaks one of the `roles`,
// words or regular expression sources, such as "content ?info(?:rmation)?"
// for NVDA's "content info" and VoiceOver's "content information", but reads
// none of the link `labels`, taken as linksRead takes them. Each phrase in
// `removed`, such as fixture text that contains a role word, is removed
// first, so it never supplies the role.
export function awaitsGroupInteraction(
  steps,
  { labels, removed = [], roles = ["navigation", "list"] },
) {
  const last = steps.at(-1) ?? [];
  if (linksRead(last, labels).length) return false;
  const words = removePhrases(normalize(last.join(" ")), removed);
  return new RegExp(`\\b(?:${roles.join("|")})\\b`).test(words);
}

// Whether `phrases` name the landmark `name` and speak the navigation role, as
// NVDA ("navigation landmark") and VoiceOver ("navigation") do. Each phrase in
// `fixture`, the text around the examples, is removed first, so it supplies
// neither the name nor the role, and the role word never comes from the name.
export function announcesNavigationLandmark(phrases, name, fixture = []) {
  const words = removePhrases(normalize(phrases.join(" ")), fixture);
  return (
    phrase(name).test(words) &&
    /\bnavigation\b/.test(removePhrases(words, [name]))
  );
}

// The link role, the one role spokenRoleOfLink reads unless given others.
const linkRole = [["link", /\blink\b/]];

// The roles `phrases` give the link `name`, read as `spokenStates` reads
// them: the word "link" in a label never counts, and speech that also names
// another of the page's link `labels`, or any fixture text listed with them,
// gives nothing. `roles` are the roles read, pairs of role and pattern, the
// link role alone by default; every one spoken comes back, so a caller that
// must reject a link announced as a button lists the button role too.
export const spokenRoleOfLink = (phrases, name, labels, roles = linkRole) =>
  spokenStates(phrases, { name, otherNames: labels, states: roles });

// The current state `phrases` speak for the link `name`: NVDA and VoiceOver
// say "current page" for aria-current="page" and "current" for other values.
// Speech that also names another of the page's link `labels` gives nothing.
export const spokenCurrentStateOf = (phrases, name, labels) =>
  spokenStates(phrases, {
    name,
    otherNames: labels,
    states: [["current", /\bcurrent\b/]],
  });

// The heading levels NVDA ("heading level 2") and VoiceOver ("heading level
// 2", or "heading 2" at some verbosity settings) speak, as numbers.
const headingLevels = [1, 2, 3, 4, 5, 6].map((level) => [
  level,
  new RegExp(`\\bheading (?:level )?${level}\\b`),
]);

// The heading levels `phrases` speak for the heading `name`, as numbers, read
// as spokenStates reads them: the word "heading" in the heading's own text
// never counts, and speech that also names one of `otherNames`, the page's
// other headings and any fixture text that holds a heading's words, gives
// nothing. Nothing is read unless the speech names the heading.
export const spokenLevelsOfHeading = (phrases, name, otherNames = []) =>
  speaksName(phrases, name)
    ? spokenStates(phrases, { name, otherNames, states: headingLevels })
    : [];

// A plain button role. A menu, toggle or popup button is a different control
// from a disclosure.
const buttonRole = /\bbutton\b/;
const otherButtonRole =
  /\b(?:menu|toggle|pop ?up) button\b|\bbutton (?:menu|submenu)\b/;

// The speech names the disclosure button `name`, gives it a plain button role
// and speaks exactly one expanded state, `state`. Speech that also names one
// of `otherNames`, such as the sentinels around the example, cannot be
// attributed to the button and gives no state. A reader may also speak a
// region or landmark that focus enters.
export function expectDisclosureButtonSpeech(
  phrases,
  state,
  { name, otherNames = [] },
) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(speaksName(phrases, name), `Button name. ${context}`).toBe(true);
  expect(words, `Button role. ${context}`).toMatch(buttonRole);
  expect(words, `Other button role. ${context}`).not.toMatch(otherButtonRole);
  expect(
    spokenExpandedState(phrases, name, otherNames),
    `Button state. ${context}`,
  ).toEqual([state]);
}

// After Space activates the disclosure button whose name and role were already
// spoken, the reader may speak only the new state. It must speak that state
// alone, and never another control's name. `name` and `otherNames` are as
// expectDisclosureButtonSpeech takes them.
export function expectDisclosureStateChangeSpeech(
  phrases,
  state,
  { name, otherNames = [] },
) {
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(
    normalize(phrases.join(" ")).length,
    `Spoken words. ${context}`,
  ).toBeGreaterThan(0);
  expect(
    spokenExpandedState(phrases, name, otherNames),
    `Button state. ${context}`,
  ).toEqual([state]);
}

// The role words a reader speaks for a button and for a link.
const controlRoles = {
  button: /\bbutton\b/,
  link: /\blink\b/,
};

// A browse line that speaks only a button role and state, with no name.
const buttonRoleOnly =
  /^(?:button|unavailable|dimmed|disabled)(?: (?:button|unavailable|dimmed|disabled))*$/;

// Where each whole-word occurrence of `name` ends in ` ${words} `.
function nameEnds(padded, name) {
  const ends = [];
  for (
    let index = padded.indexOf(` ${name} `);
    index >= 0;
    index = padded.indexOf(` ${name} `, index + 1)
  )
    ends.push(index + 1 + name.length);
  return ends;
}

// Speech checks for a page whose buttons and links carry `labels`, every
// label a reader could run into. `ambiguous` labels are words readers also
// speak on their own, so hearing one never shows that speech crossed into
// another control.
export function createControlSpeech({ labels, ambiguous = [] }) {
  const demoLabels = labels.map(normalize);
  const loose = ambiguous.map(normalize);
  // Labels that only ever mean another control.
  const otherLabels = demoLabels.filter((name) => !loose.includes(name));

  // The words that belong to the control labelled `target`. NVDA's browse
  // cursor reads a whole line of inline controls at once, each as role,
  // state, then name: "button, Focus, button, unavailable, Save draft". When
  // a capture names another control, only the words after the previous
  // control's name, through `target`, belong to it.
  function attributedWords(words, target) {
    const padded = ` ${words} `;
    const start = padded.indexOf(` ${target} `);
    const others = demoLabels.filter((name) => name !== target);
    if (
      start < 0 ||
      !otherLabels.some(
        (name) => name !== target && padded.includes(` ${name} `),
      )
    )
      return words;
    const previous = Math.max(
      0,
      ...others.flatMap((name) =>
        nameEnds(padded, name).filter((end) => end <= start),
      ),
    );
    return padded.slice(previous, start + 1 + target.length).trim();
  }

  // The words `phrases` attribute to the button or link labelled `label`
  // name it, speak `role` and not the other role, speak no other demo label,
  // and report unavailability exactly when `disabled`. A suite with other
  // controls passes `otherNames`: the whole speech is then the control's, and
  // it must speak none of those names. `unspoken` maps a noun to a pattern the
  // speech must not match once the label is removed, such as an image role.
  function expectControlSpeech(
    phrases,
    label,
    role,
    { disabled = false, otherNames, unspoken = {} } = {},
  ) {
    const target = normalize(label);
    const spoken = normalize(phrases.join(" "));
    const context = `Speech: ${JSON.stringify(phrases)}`;
    expect(spoken.length, context).toBeGreaterThan(0);
    const words = otherNames ? spoken : attributedWords(spoken, target);
    expect(` ${words} `, `The speech must name ${label}. ${context}`).toContain(
      ` ${target} `,
    );
    const others = otherNames?.map(normalize) ?? otherLabels;
    expect(
      others.filter((name) => name !== target && words.includes(name)),
      `Other controls named. ${context}`,
    ).toEqual([]);
    const rest = words.replaceAll(target, "");
    expect(rest, `The speech must announce a ${role} role. ${context}`).toMatch(
      controlRoles[role],
    );
    const otherRole = role === "button" ? "link" : "button";
    expect(
      rest,
      `The speech must not announce a ${otherRole} role. ${context}`,
    ).not.toMatch(controlRoles[otherRole]);
    if (disabled)
      expect(rest, `The speech must announce unavailable. ${context}`).toMatch(
        unavailable,
      );
    else
      expect(
        rest,
        `The speech must not announce unavailable. ${context}`,
      ).not.toMatch(unavailable);
    for (const [noun, pattern] of Object.entries(unspoken))
      expect(
        rest,
        `The speech must announce no ${noun}. ${context}`,
      ).not.toMatch(pattern);
  }

  // The first browse step that speaks `label`. NVDA can put the role on the
  // line before the name, so a line that matches `roleOnly`, a button role
  // and state with no name by default, is joined to the next one. A line
  // naming another control never lends its role.
  function speechNaming(steps, label, { roleOnly = buttonRoleOnly } = {}) {
    const target = normalize(label);
    let pending = [];
    for (const speech of steps) {
      const words = normalize(speech.join(" "));
      if (!words) continue;
      if (` ${words} `.includes(` ${target} `)) return [...pending, ...speech];
      pending = roleOnly.test(words) ? speech : [];
    }
    return undefined;
  }

  return { expectControlSpeech, speechNaming };
}
