import { normalize, phrase } from "#support/native/speech.mjs";

/**
 * True when `phrases` speak `field`'s label as words of their own. The legend
 * ("Enter a code") and the requirements heading ("Code requirements") hold the
 * label's word, so both are removed first and cannot supply the label.
 */
export function speaksLabel(phrases, field) {
  let words = normalize(phrases.join(" "));
  for (const context of [field.legend, field.heading])
    words = words.replace(phrase(context, "g"), " ");
  return phrase(field.label).test(words);
}

/**
 * Each whole screen-reader summary that `phrases` speak for `field`, as the
 * status of every requirement in list order. A summary needs each
 * requirement's text followed by "status complete" or "status incomplete",
 * so the visible list text alone, or a summary cut short, gives none. Every
 * summary spoken counts, so a repeated summary and an outdated one before
 * the current one each give two.
 */
export function spokenSummaries(phrases, field) {
  const pattern = new RegExp(
    `(?<!\\S)${field.requirements
      .map(({ text }) => `${normalize(text)} status (complete|incomplete)`)
      .join(" ")}(?!\\S)`,
    "g",
  );
  return [...normalize(phrases.join(" ")).matchAll(pattern)].map(
    ([, ...statuses]) =>
      field.requirements.map(({ text }, index) => ({
        text,
        status: statuses[index],
      })),
  );
}
