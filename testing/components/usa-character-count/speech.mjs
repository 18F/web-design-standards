import { normalize } from "#support/native/speech.mjs";

/**
 * The screen-reader status messages from packages/usa-character-count, in the
 * order spoken. The painted count says "N characters over limit" without the
 * "Character limit exceeded" lead-in; it is aria-hidden, so speech of it alone
 * does not count as the status.
 */
const statusMessage =
  /\bcharacter limit exceeded (\d+) characters? over limit\b|\b(\d+) characters? left\b|\b(\d+) characters allowed\b/g;

export function spokenCounts(speech) {
  return [...normalize(speech.join(" ")).matchAll(statusMessage)].map(
    ([, over, left, allowed]) => {
      if (over !== undefined) return { state: "over", count: Number(over) };
      if (left !== undefined) return { state: "left", count: Number(left) };
      return { state: "allowed", count: Number(allowed) };
    },
  );
}
