import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { focusedDescription } from "#support/focus.mjs";
import { unfocusedShot } from "#support/pixels.mjs";

export const navs = ".usa-pagination";
export const controls = ".usa-pagination :is(a, button)";
export const currentPages = ".usa-pagination .usa-current";
export const overflowLabel = "ellipsis indicating non-visible pages";

/**
 * The words each story's data gives the arrows and page names. A page is
 * named "<page> <number>", and the last page of a bounded set "<last> <page
 * in lower case> <number>", as `_pagination-button.twig` joins them. The
 * test pattern's last pages say "Last page" without the stories' comma, and
 * its single page has no last label at all, so its name starts with the
 * lower-case page word.
 */
const english = {
  previous: "Previous",
  next: "Next",
  page: "Page",
  last: "Last page,",
};
const spanish = {
  previous: "Anterior",
  next: "Siguiente",
  page: "Página",
  last: "Última página,",
};
const testPattern = { ...english, last: "Last page" };
const singlePage = { ...english, last: "" };

/**
 * One navigation from its landmark name and a pattern of its items in
 * order: `<` and `>` the previous and next arrows, `…` an overflow item, a
 * number a page, `*` before a number the current page and `!` after it the
 * last page of a bounded set. `element` is the tag of every control.
 */
function nav(name, pattern, words, element = "a") {
  let position = -1;
  const control = (item) => {
    position += 1;
    return { ...item, element, position };
  };
  const items = pattern.split(" ").map((token) => {
    if (token === "…")
      return { kind: "overflow", text: "…", label: overflowLabel };
    if (token === "<")
      return control({
        kind: "previous",
        text: words.previous,
        label: `${words.previous} ${words.page.toLowerCase()}`,
      });
    if (token === ">")
      return control({
        kind: "next",
        text: words.next,
        label: `${words.next} ${words.page.toLowerCase()}`,
      });
    const number = token.replace(/[*!]/g, "");
    return control({
      kind: "page",
      text: number,
      label: token.endsWith("!")
        ? `${words.last} ${words.page.toLowerCase()} ${number}`.trim()
        : `${words.page} ${number}`,
      current: token.startsWith("*"),
    });
  });
  return { name, element, items };
}

const englishStory = nav("Pagination", "< 1 … 9 *10 11 … 24! >", english);
const buttonStory = nav(
  "Pagination",
  "< 1 … 9 *10 11 … 24! >",
  english,
  "button",
);
const spanishStory = nav("Paginación", "< 1 … 9 *10 11 … 24! >", spanish);
const spanishUnboundedStory = nav(
  "Paginación,",
  "< 1 … 9 *10 11 12 … >",
  spanish,
);

/**
 * The navigations of each variant and integration in document order. The
 * status integration renders the buttons story, and the Spanish wrapper
 * both Spanish stories.
 */
export const layouts = {
  default: [englishStory],
  unbounded: [nav("Pagination,", "< 1 … 9 *10 11 12 … >", english)],
  buttons: [buttonStory],
  spanish: [spanishStory],
  "spanish-unbounded": [spanishUnboundedStory],
  test: [
    nav("pagination single page test", "*1!", singlePage),
    nav("pagination four items test", "*1 2 3 4! >", testPattern),
    nav("pagination one of seven test", "*1 2 3 4 5 6 7! >", testPattern),
    nav("pagination five of seven test", "< 1 2 3 4 *5 6 7! >", testPattern),
    nav("pagination one of eight test", "*1 2 3 4 5 … 8! >", testPattern),
    nav("pagination two of eight test", "< 1 *2 3 4 5 … 8! >", testPattern),
    nav("pagination four of eight test", "< 1 2 3 *4 5 … 8! >", testPattern),
    nav("pagination five of eight test", "< 1 … 4 *5 6 7 8! >", testPattern),
    nav("pagination six of eight test", "< 1 … 4 5 *6 7 8! >", testPattern),
    nav("pagination one of nine test", "*1 2 3 4 5 … 9! >", testPattern),
    nav("pagination two of nine test", "< 1 *2 3 4 5 … 9! >", testPattern),
    nav("pagination four of nine test", "< 1 2 3 *4 5 … 9! >", testPattern),
    nav("pagination five of nine test", "< 1 … 4 *5 6 … 9! >", testPattern),
    nav("pagination six of nine test", "< 1 … 5 *6 7 8 9! >", testPattern),
    nav("unbounded pagination one of seven test", "*1 2 3 4 5 6 … >", english),
    nav("unbounded pagination two of nine test", "< 1 *2 3 4 5 6 … >", english),
    nav(
      "unbounded pagination four of nine test",
      "< 1 2 3 *4 5 6 … >",
      english,
    ),
    nav(
      "unbounded pagination five of nine test",
      "< 1 2 3 4 *5 6 … >",
      english,
    ),
    nav("unbounded pagination six of nine test", "< 1 … 5 *6 7 8 … >", english),
  ],
  "test-elements": [
    nav("pagination rendered with links", "< 1 … 9 *10 11 … 24! >", english),
    nav(
      "pagination rendered with buttons",
      "< 1 … 9 *10 11 … 24! >",
      english,
      "button",
    ),
    nav(
      "unbounded pagination rendered with buttons",
      "< 1 2 3 4 *5 6 … >",
      english,
      "button",
    ),
  ],
  status: [buttonStory],
  "spanish-wrapper": [spanishStory, spanishUnboundedStory],
};

/**
 * The test pattern's first two navigations, a single page and four pages,
 * are the only lists in any story with fewer than seven items below the
 * tablet breakpoint. `count` is how many navigations the selector matches.
 */
export const shortLists = {
  selector:
    "#pagination-example > section:first-of-type > .usa-pagination:nth-of-type(-n + 2)",
  count: 2,
};
export const longLists = `.usa-pagination:not(${shortLists.selector})`;

const isArrow = ({ kind }) => kind === "previous" || kind === "next";

/**
 * Whether the arrows are hidden: below the tablet breakpoint
 * _usa-pagination.scss hides them with display: none, so they are neither
 * shown nor focusable.
 */
export const arrowsHidden = (page) =>
  page.evaluate(() => !window.matchMedia("(min-width: 40em)").matches);

/**
 * The items of `variant` the current layout shows, in document order, with
 * the index of each item's navigation. `navCount` keeps only the first
 * navigations, and `controlsOnly` leaves out the overflow items.
 */
export async function shownItems(
  page,
  variant,
  { navCount = Infinity, controlsOnly = false } = {},
) {
  const hidden = await arrowsHidden(page);
  return layouts[variant]
    .slice(0, navCount)
    .flatMap(({ items }, index) =>
      items
        .filter(
          (item) =>
            !(hidden && isArrow(item)) &&
            !(controlsOnly && item.kind === "overflow"),
        )
        .map((item) => ({ ...item, nav: index })),
    );
}

/** The control at `position` among the links or buttons of navigation `nav`. */
export const controlAt = (page, { nav: index, position }) =>
  page.locator(navs).nth(index).locator("a, button").nth(position);

/**
 * The navigation index and control position of the focused element, or null
 * when focus is not on a pagination control.
 */
export const focusedControl = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    const navigation = active?.closest(".usa-pagination");
    if (!navigation || !active.matches("a, button")) return null;
    return {
      nav: [...document.querySelectorAll(".usa-pagination")].indexOf(
        navigation,
      ),
      position: [...navigation.querySelectorAll("a, button")].indexOf(active),
    };
  });

/** Scrolls the page vertically, never sideways, until `locator` is in view. */
const scrollIntoViewVertically = (locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    if (box.top < 16 || box.bottom > window.innerHeight - 16)
      window.scrollBy(0, box.top - window.innerHeight / 2);
  });

/**
 * Focuses the sentinel before the paginations, then presses Tab once per
 * control `variant` shows, expecting each press to land on the next control
 * in document order. `visit(control, index, before)` runs on each control,
 * where `before` is an unfocusedShot taken before that press when
 * `unfocusedShots` is on; the next control is then scrolled into view
 * first, so the Tab does not scroll the page between the two screenshots.
 * `navCount` stops after the first navigations. Returns the controls.
 */
export async function walkControls(
  page,
  variant,
  visit = async () => {},
  { unfocusedShots = false, navCount } = {},
) {
  const expected = await shownItems(page, variant, {
    navCount,
    controlsOnly: true,
  });
  await page.locator("#before-pagination").focus();
  for (const [index, control] of expected.entries()) {
    let before;
    if (unfocusedShots) {
      await scrollIntoViewVertically(controlAt(page, control));
      before = await unfocusedShot(page);
    }
    await page.keyboard.press("Tab");
    expect(
      await focusedControl(page),
      `Tab ${index + 1} must reach "${control.label}" in navigation ${control.nav + 1}, not ${await focusedDescription(page)}`,
    ).toEqual({ nav: control.nav, position: control.position });
    await visit(control, index, before);
  }
  return expected;
}

/** The trimmed aria-label of every control activated so far, in order. */
export const clicks = recordsOf("paginationClicks");
