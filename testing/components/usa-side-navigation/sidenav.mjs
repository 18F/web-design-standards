import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";

export const links = ".usa-sidenav a";
export const currentLinks = ".usa-sidenav .usa-current";

/**
 * The links of each variant and integration in document order, with the
 * nesting level of each (1 for the top list) and which are styled as
 * current. The one-level story repeats the default story's items under
 * another landmark name, and the grid-container integration renders the
 * three-levels story.
 */
const oneLevel = [
  { label: "Current page", level: 1, current: true },
  { label: "Parent link", level: 1 },
  { label: "Parent link", level: 1 },
];
const threeLevels = [
  { label: "Parent link", level: 1 },
  { label: "Current page", level: 1, current: true },
  { label: "Child link", level: 2 },
  { label: "Child link", level: 2 },
  { label: "Grandchild link", level: 3 },
  { label: "Grandchild link", level: 3, current: true },
  { label: "Grandchild link", level: 3 },
  { label: "Child link", level: 2 },
  { label: "Parent link", level: 1 },
];
export const layouts = {
  default: oneLevel,
  "one-level": oneLevel,
  "two-levels": [
    { label: "Parent link", level: 1 },
    { label: "Current page", level: 1, current: true },
    { label: "Child link", level: 2 },
    { label: "Child link", level: 2 },
    { label: "Child link", level: 2, current: true },
    { label: "Parent link", level: 1 },
  ],
  "three-levels": threeLevels,
  "grid-container": threeLevels,
};

/** The landmark name each story's data gives the navigation. */
export const landmarkNames = {
  default: "Side navigation",
  "one-level": "Side navigation,",
  "two-levels": "Side navigation,,",
  "three-levels": "Side navigation,,,",
};

/**
 * The position of the focused element among the side navigation's links, or
 * -1 when focus is elsewhere.
 */
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/**
 * Tabs from the sentinel before the side navigation through every link of
 * `variant`, expecting each press to land on the next link in document
 * order. `visit(index, before)` runs on each link, and the other options,
 * such as `key` and `leave`, pass to `expectTabThroughLinks`: Shift+Tab
 * walks back from the sentinel after, and `leave` expects one more press to
 * leave the side navigation.
 */
export const walkLinks = (page, variant, visit, options = {}) =>
  expectTabThroughLinks(
    page,
    layouts[variant].map(({ label }) => label),
    { name: "side-navigation", selector: links, visit, ...options },
  );

// The CSS that removes the current bar from every current link.
export const hideCurrentBar =
  ".usa-sidenav .usa-current::after { display: none !important; }";

// A CSS selector that matches link `index` alone, by the position of its
// item at each level, so CSS can change one link without its neighbors.
export const linkSelector = (page, index) =>
  page.evaluate((position) => {
    const steps = [];
    let item =
      document.querySelectorAll(".usa-sidenav a")[position].parentElement;
    for (;;) {
      steps.unshift(
        `li:nth-child(${[...item.parentElement.children].indexOf(item) + 1})`,
      );
      if (item.parentElement.matches(".usa-sidenav")) break;
      item = item.parentElement.parentElement;
    }
    return `.usa-sidenav > ${steps.join(" > ul > ")} > a`;
  }, index);
