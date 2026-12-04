import { spokenStates } from "#support/native/speech.mjs";
import { linkLabels } from "#components/usa-in-page-navigation/navigation.mjs";

// The names on the default page the native tests read: the title and every
// link. "Vitae ligula" is also part of a longer link name, which spokenStates
// removes first.
const pageNames = ["On this page", ...linkLabels.default];

// Readers speak aria-current as a phrase with the word current, such as
// "current location" or "current page", so that word is the state.
const currentStates = [["current", /\bcurrent\b/]];

// The current states `phrases` speak for the link called `name`. A capture
// that also names another link or the title cannot be attributed safely to
// it.
export const spokenCurrentState = (phrases, name) =>
  spokenStates(phrases, { name, otherNames: pageNames, states: currentStates });
