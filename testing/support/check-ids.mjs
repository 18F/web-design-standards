import { readFileSync } from "node:fs";
import path from "node:path";
import { config, root } from "./harness-config.mjs";

// A test title starts with one bracketed check ID, such as "[CB-K02] ..." or
// "[RB-V04-disabled] ...". The requirements.csv files map the IDs to
// criteria. The parser still returns every leading ID so the traceability
// test can reject a title that carries more than one.
export function titleCheckIds(title) {
  const pattern = /\[([A-Z]{2,3}-[A-Za-z0-9-]+)\]/y;
  const ids = [];
  for (let match = pattern.exec(title); match; match = pattern.exec(title))
    ids.push(match[1]);
  return ids;
}

// The letter after the prefix names the kind of check.
export const checkLetters = {
  A: "axe scan of a rendered state",
  C: "reviewed copy: shipped wording a person judged clear",
  E: "errors: validation messages, identification, suggestion and prevention",
  K: "keyboard operation, tab order and focus management",
  L: "live status messages",
  M: "markup contract, checked without a browser",
  N: "screen reader output, its speech parsing and its prerequisites",
  O: "reading order matches visual order",
  P: "pointer: mouse and label activation, cancellation, target size",
  R: "reflow and text spacing",
  S: "semantics: roles, names, states and relationships",
  T: "touch: emulated phone taps, tap cancellation, orientation",
  V: "visual paint: focus ring, contrast, forced colors, themes, motion",
  W: "Windows high contrast palettes",
  Z: "browser zoom and text-only zoom",
};

// A component test file is named for one concern, optionally followed by a
// facet ("keyboard-typeahead"), and every test in it takes the concern's
// letter.
export const concernLetters = {
  axe: "A",
  copy: "C",
  errors: "E",
  keyboard: "K",
  status: "L",
  markup: "M",
  "screen-reader": "N",
  speech: "N",
  "reading-order": "O",
  pointer: "P",
  reflow: "R",
  semantics: "S",
  tap: "T",
  visual: "V",
  "high-contrast": "W",
  resize: "Z",
  "text-zoom": "Z",
};

// The concern a test file is named for, or null. "screen-reader-prerequisite"
// is the screen-reader concern with a prerequisite facet.
export function fileConcern(file) {
  const stem = file.split("/").at(-1).split(".")[0];
  return (
    Object.keys(concernLetters)
      .filter((concern) => stem === concern || stem.startsWith(`${concern}-`))
      .sort((a, b) => b.length - a.length)[0] ?? null
  );
}

// "CB-K02-disabled" splits into its prefix, letter, number and optional
// lowercase suffix; an ID of another shape parses to null. Number 00 is an
// environment prerequisite.
export function parseCheckId(id) {
  const match = id.match(
    /^([A-Z]{2})-([A-Z])(\d{2})(?:-([a-z0-9]+(?:-[a-z0-9]+)*))?$/,
  );
  if (!match || !checkLetters[match[2]]) return null;
  const [, prefix, letter, number, suffix = null] = match;
  return {
    prefix,
    letter,
    number,
    suffix,
    base: `${prefix}-${letter}${number}`,
  };
}

// Each component's reserved check-ID prefix, from the JSON file the harness
// configuration's checkIdPrefixes names. Reserve one for every component the
// project publishes, so a new suite never edits the file and two suites never
// share a prefix. Check IDs and known-issue names in a component's directory
// start with its prefix; testing/support/traceability.unit.test.mjs enforces
// this.
export const checkIdPrefixes = Object.freeze(
  JSON.parse(readFileSync(path.resolve(root, config.checkIdPrefixes), "utf8")),
);
