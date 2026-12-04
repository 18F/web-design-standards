import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";
import { unfocusedShot } from "#support/pixels.mjs";

export const links = ".usa-collection__heading a";
export const items = ".usa-collection__item";

/**
 * Every element of an item, apart from the title link, that shows its own
 * text: the description, each author, date, source or topic, and the
 * calendar's month and day.
 */
export const itemText = [
  ".usa-collection__description",
  ".usa-collection__meta-item",
  ".usa-collection__calendar-date-month",
  ".usa-collection__calendar-date-day",
].join(", ");

/**
 * The three articles the default, fancy-date and media stories share: the
 * title, the media story's alt text, the fancy-date story's day of September,
 * and the author and date list and topics list the default and media stories
 * show.
 */
const articles = [
  {
    title: "Gears of Government President’s Award winners",
    picture: "Gears of Government Awards - President's Award",
    day: "30",
    details: ["By Sondra Ainsworth and Constance Lu", "September 30, 2020"],
    topics: ["New", "PMA", "OMB"],
  },
  {
    title: "Women-owned small business dashboard",
    picture: "Woman Owned Small Business Federal Contracts",
    day: "30",
    details: ["By Constance Lu", "September 30, 2020"],
    topics: ["SBA"],
  },
  {
    title:
      "September 2020 updates show progress on cross-agency and agency priority goals",
    picture: "September 2020 Updates",
    day: "17",
    details: ["By Eric L. Miller", "September 17, 2020"],
    topics: ["Quarterly update", "CAP goal", "APG", "PMA", "Success story"],
  },
];

/**
 * The items of each story in document order. An item lists the parts it
 * shows: `picture` (an image's alt text), `date` (the calendar's month and
 * day), a `description` paragraph, `details` (the items of the list named
 * "More information") and `topics` (the tags of the list named "Topics").
 * The only-headers story's third item, a link on the consumer's own site,
 * shows no source.
 */
export const layouts = {
  default: articles.map(({ title, details, topics }) => ({
    title,
    description: true,
    details,
    topics,
  })),
  "fancy-date": articles.map(({ title, day }) => ({
    title,
    date: ["SEP", day],
    description: true,
  })),
  media: articles.map(({ title, picture, details, topics }) => ({
    title,
    picture,
    description: true,
    details,
    topics,
  })),
  "only-headers": [
    {
      title: "The eight principles of mobile-friendliness",
      details: ["Digital.gov"],
    },
    { title: "The USWDS maturity model", details: ["U.S. Web Design System"] },
    { title: "A news item that’s on our own site" },
    {
      title: "The key role of product owners in federated data projects",
      details: ["18F"],
    },
    {
      title:
        "Progress on Cross-Agency Priority (CAP) goals and Agency Priority Goals (APGs)",
      details: ["Performance.gov"],
    },
  ],
};

// The number of itemText elements the items of `variant` show, summed.
export const itemTextCount = (variant) =>
  layouts[variant].reduce(
    (sum, { description, date = [], details = [], topics = [] }) =>
      sum +
      (description ? 1 : 0) +
      date.length +
      details.length +
      topics.length,
    0,
  );

/**
 * Wraps each line a title link shows in an unstyled span marked
 * `data-title-line` with the link's position, so each line the pointer can
 * press is measured as its own box. A wrapped inline link is pressed on its
 * lines, while its bounding box also holds the empty end of its shorter line,
 * where the box's center can fall. Splitting again after a resize follows
 * the new line breaks, and the link's lines must keep their boxes.
 */
export async function splitTitleLines(page) {
  const problems = await page.locator(links).evaluateAll((elements) =>
    elements.flatMap((link, index) => {
      const boxes = (element) =>
        [...element.getClientRects()].map(({ left, top, width, height }) =>
          [left, top, width, height].map((value) => value.toFixed(1)).join(),
        );
      link.replaceChildren(link.textContent);
      const before = boxes(link);
      const text = link.firstChild;
      const range = document.createRange();
      const lines = [];
      for (let offset = 0; offset < text.length; offset += 1) {
        range.setStart(text, offset);
        range.setEnd(text, offset + 1);
        const { top, bottom } = range.getBoundingClientRect();
        const line = lines.at(-1);
        if (line && top < line.bottom) line.text += text.data[offset];
        else lines.push({ text: text.data[offset], bottom });
      }
      link.replaceChildren(
        ...lines.map((line) => {
          const span = document.createElement("span");
          span.dataset.titleLine = String(index);
          span.textContent = line.text;
          return span;
        }),
      );
      const after = boxes(link);
      const unsplit = [...link.children].filter(
        (span) => span.getClientRects().length !== 1,
      );
      return [
        ...(after.join(" ") === before.join(" ")
          ? []
          : [`title link ${index + 1} moved from ${before} to ${after}`]),
        ...(unsplit.length
          ? [`title link ${index + 1} has a span on two lines`]
          : []),
      ];
    }),
  );
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/** The line spans splitTitleLines gave the title link at `index`. */
export const titleLines = (page, index) =>
  page.locator(`[data-title-line="${index}"]`);

// The positions among the title links of every link the consumer has
// activated, in order.
export const activations = recordsOf("collectionClicks");

// The position of the focused element among the title links, or -1 when
// focus is elsewhere.
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/**
 * Focuses the sentinel before the collection, then presses Tab once per
 * title link in `variant`, expecting each press to land on the next title in
 * document order. `visit(index, before)` runs on each link. With
 * `unfocusedShots`, `before` is an unfocusedShot taken before that press,
 * once the link is scrolled into view, so focus moves no pixels but the
 * ring's. The other `options` pass to `expectTabThroughLinks`.
 */
export const walkLinks = (
  page,
  variant,
  visit,
  { unfocusedShots = false, ...options } = {},
) =>
  expectTabThroughLinks(
    page,
    layouts[variant].map(({ title }) => title),
    {
      name: "collection",
      selector: links,
      visit,
      ...(unfocusedShots && {
        beforePress: async (index) => {
          await page.locator(links).nth(index).scrollIntoViewIfNeeded();
          return unfocusedShot(page);
        },
      }),
      ...options,
    },
  );
