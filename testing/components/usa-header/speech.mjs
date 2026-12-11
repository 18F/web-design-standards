import { spokenExpandedState } from "#support/native/speech.mjs";

// The names of the header controls the native tests reach. Readers speak the
// story labels' angle brackets differently, or not at all, and normalized
// speech keeps only letters and digits.
const controlNames = [
  "current section",
  "simple link",
  "section",
  "close",
  "menu",
];

// The expanded states `phrases` speak for the header control called `name`.
// A capture that also names another header control cannot be attributed
// safely to it.
export const headerExpandedState = (phrases, name) =>
  spokenExpandedState(phrases, name, controlNames);
