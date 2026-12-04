import {
  announcesListWithItems,
  announcesNavigationLandmark,
  awaitsGroupInteraction,
  normalize,
  phrase,
  spokenCurrentStateOf,
  spokenRoleOfLink,
} from "#support/native/speech.mjs";

/**
 * Every link label and current page name on the pages the native tests
 * open, normalized and longest first, so the words "federal contracting" in
 * a current page name are never read as the "Federal Contracting" link.
 */
const labels = [
  "economically disadvantaged women owned small business federal contracting program",
  "women owned small business federal contracting program",
  "contracting assistance programs",
  "federal contracting",
  "probe second link",
  "probe destination",
  "probe third link",
  "probe first link",
  "home",
];

/**
 * Fixture text around the examples. The sentinels contain the word
 * "breadcrumbs", which is not the landmark name.
 */
const fixtureText = [
  "breadcrumb test",
  "before breadcrumbs",
  "after breadcrumbs",
];

/**
 * Any label as whole words. Where several labels start at the same word the
 * longest wins, so a current page name is read whole.
 */
const anyLabel = new RegExp(`(?<!\\S)(?:${labels.join("|")})(?!\\S)`, "g");

/**
 * The labels one cursor step reads, each with its words. NVDA's browse mode
 * reads the trail's inline items as one line of up to 100 characters, so
 * one step can read several crumbs: "Breadcrumbs, navigation landmark,
 * list, with 4 items, link, Home, link, Federal Contracting, ...". NVDA
 * speaks an item's states and role before its name, so a crumb's words run
 * from the end of the label before it, or the start, to the end of its own.
 */
function crumbsRead(step) {
  const words = normalize(step.join(" "));
  let start = 0;
  return [...words.matchAll(anyLabel)].map((match) => {
    const end = match.index + match[0].length;
    const crumb = { label: match[0], words: words.slice(start, end).trim() };
    start = end;
    return crumb;
  });
}

/**
 * The speech of the crumb `name`: that crumb's words when the speech reads
 * `name` once among other labels, else the whole speech. Whole speech that
 * names another label gives no role or state.
 */
function crumbSpeech(phrases, name) {
  const read = crumbsRead(phrases);
  const own = read.filter(({ label }) => label === normalize(name));
  return read.length > 1 && own.length === 1 ? [own[0].words] : phrases;
}

/**
 * When NVDA's line ends partway through a label, its next line repeats the
 * words spoken before the label, such as its state, then reads the rest:
 * "..., current page, Women-owned small business federal" and then
 * "current page, contracting program". Returns the two steps as one, with
 * the repeated words dropped, or undefined when `after` does not continue
 * a label that `before` ends with.
 */
function continuedLine(before, after) {
  const head = normalize(before.join(" "));
  const tail = normalize(after.join(" "));
  for (const label of labels) {
    const words = label.split(" ");
    for (let cut = 1; cut < words.length; cut += 1) {
      const rest = tail.search(phrase(words.slice(cut).join(" ")));
      if (rest === -1) continue;
      const start = [tail.slice(0, rest).trim(), ...words.slice(0, cut)]
        .filter(Boolean)
        .join(" ");
      if (head === start || head.endsWith(` ${start}`))
        return [`${head} ${tail.slice(rest)}`];
    }
  }
  return undefined;
}

/** The cursor steps, each step that continues a label joined to the one before. */
function joinedLines(steps) {
  const lines = [];
  for (const step of steps) {
    const joined = lines.length ? continuedLine(lines.at(-1), step) : undefined;
    if (joined) lines[lines.length - 1] = joined;
    else lines.push(step);
  }
  return lines;
}

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the link or current page `label`, and that step as `line`. Each
 * step is the phrase log of exactly one screen reader cursor action; a step
 * that continues a label is joined to the step before it.
 */
export function speechUntilLabel(steps, label) {
  const lines = joinedLines(steps);
  const index = lines.findIndex((line) =>
    crumbsRead(line).some((crumb) => crumb.label === normalize(label)),
  );
  return index === -1
    ? { reached: false, phrases: lines.flat() }
    : {
        reached: true,
        phrases: lines.slice(0, index + 1).flat(),
        line: lines[index],
      };
}

/**
 * VoiceOver can present a landmark or a list as a group that the cursor must
 * enter. The last step announced a landmark or a list role but read no label.
 */
export const awaitsInteraction = (steps) =>
  awaitsGroupInteraction(steps, { labels });

/**
 * Whether speech names the landmark `name` and speaks the navigation role.
 * Neither the name nor the role ever comes from the fixture text.
 */
export const announcesLandmark = (phrases, name) =>
  announcesNavigationLandmark(phrases, name, fixtureText);

/** Whether a stretch of speech announces a list of four items, one per crumb. */
export const announcesListOfFour = (phrases) =>
  announcesListWithItems(phrases, 4);

/**
 * Whether speech calls the link `name` a link. The word "link" in a label
 * never counts. In speech that reads several crumbs only the words of
 * `name`'s crumb count.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(crumbSpeech(phrases, name), name, labels);

/**
 * The current state speech gives the item `name`: NVDA and VoiceOver say
 * "current page" for aria-current="page". In speech that reads several
 * crumbs only the words of `name`'s crumb count.
 */
export const spokenCurrentState = (phrases, name) =>
  spokenCurrentStateOf(crumbSpeech(phrases, name), name, labels);
