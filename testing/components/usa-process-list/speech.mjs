import {
  announcesListWithItems,
  normalize,
  phrase,
  removePhrases,
} from "#support/native/speech.mjs";

/**
 * Fixture text around every example. Each phrase contains "list" or "lists",
 * so they are removed before looking for the spoken list role.
 */
const fixtureText = [
  "before process lists",
  "after process lists",
  "process list test",
];
/**
 * Speech around a step's number that is not the number itself: a list
 * announcement with its count, as NVDA ("list with 3 items") and VoiceOver
 * ("list 3 items") speak it, a heading level and an item position.
 */
const notStepNumbers = [
  /(?<!\S)list (?:with )?\d+ items(?!\S)/g,
  /(?<!\S)\d+ items list(?!\S)/g,
  /(?<!\S)heading level \d+(?!\S)/g,
  /(?<!\S)\d+ of \d+(?!\S)/g,
];
/** Each step's number as a screen reader may speak it. */
const spokenNumbers = [
  ["1", "one"],
  ["2", "two"],
  ["3", "three"],
];
const numberWord = /(?<!\S)(?:\d+|one|two|three)(?!\S)/g;

const has = (words, spoken) => phrase(spoken).test(words);

/**
 * The speech that belongs to the example. Each move is the phrase log of
 * exactly one screen reader cursor action. The example's speech is every move
 * from the before-control up to the move that reaches the after-control.
 * `entered` is true once any move speaks, and `visits` counts the `titles`
 * spoken.
 */
export function processListSpeech(moves, titles) {
  const segment = [];
  let ended = false;
  for (const move of moves) {
    if (has(normalize(move.join(" ")), "after process lists")) {
      ended = true;
      break;
    }
    segment.push(move);
  }
  const words = normalize(segment.flat().join(" "));
  return {
    entered: segment.some((move) => move.some((spoken) => spoken.trim())),
    ended,
    visits: titles.filter((title) => has(words, title)).length,
    phrases: segment.flat(),
    segment,
  };
}

/**
 * Whether the speech before `firstTitle` announces a list of three items. The
 * first step's own nested list also has three items, so only speech before
 * the first title counts.
 */
export function announcesStepList(phrases, firstTitle) {
  const words = normalize(phrases.join(" "));
  const title = phrase(firstTitle).exec(words);
  return announcesListWithItems(
    [title ? words.slice(0, title.index) : words],
    3,
    { exclude: fixtureText },
  );
}

/**
 * For each of `titles`, in order, whether the last number spoken between the
 * previous title and this one is the step's own number. A title that is never
 * spoken, or spoken before the previous one, is false, and so is every title
 * after it.
 */
export function numbersBeforeTitles(phrases, titles) {
  const words = notStepNumbers.reduce(
    (remaining, pattern) => remaining.replace(pattern, "_"),
    removePhrases(normalize(phrases.join(" ")), fixtureText),
  );
  let from = 0;
  return titles.map((title, index) => {
    const match = from < 0 ? null : phrase(title).exec(words.slice(from));
    if (!match) {
      from = -1;
      return false;
    }
    const before = words.slice(from, from + match.index);
    from += match.index + match[0].length;
    const numbers = before.match(numberWord) ?? [];
    return spokenNumbers[index].includes(numbers.at(-1));
  });
}
