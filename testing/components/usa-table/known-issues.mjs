// Known issues in the table suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TB-SCROLL-CONTAINER-NAME-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers reach the scrollable table's container with the Tab key but hear no name or role for it.",
    description:
      "packages/usa-table/src/usa-table.twig, which the scrollable stories extend, and usa-table--sortable.twig, `.usa-table-container--scrollable`: the div gets tabindex 0 so the keyboard can scroll it, but no role and no aria-label or aria-labelledby, so the focus stop is exposed as an unnamed generic element.",
  },
  {
    name: "TB-SORT-BUTTON-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on a sort button is too faint against the gray or blue column header behind it.",
    description:
      "packages/uswds-elements/src/styles/_focus.scss, `button:not([disabled]):focus`: the `$theme-focus-color` outline (offset 0) on `.usa-table__header__button` borders the header fill on both sides. blue-40v (#2491ff) against base-lighter (#dfe1e2): 2.44:1 and against accent-cool-light (#97d4ea): 1.97:1, needs 3:1.",
  },
  {
    name: "TB-SORT-ICON-CONTRAST-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In a dark high-contrast mode the sort arrows in the column headers turn nearly invisible against the black header.",
    description:
      "packages/uswds-core/src/styles/mixins/general/table.scss, `table-button-unsorted-styles` and `table-button-sorted-*-styles`: the icon groups get a fixed `fill` token with no forced-colors rule, and SVG fill is not forced, so Chromium keeps it. Icon ink (#1b1b1b) against the dark Canvas (#000000): 1.2:1, needs 3:1.",
  },
  {
    name: "TB-STICKY-HEADER-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Moving backward with the keyboard in a sticky header table can hide the focused link completely behind the header row.",
    description:
      'packages/uswds-core/src/styles/mixins/general/table.scss, `usa-table--sticky-header`: `thead` is `position: sticky` and rows get no scroll margin, so Shift+Tab does not scroll a link in view under it: at 390 by 650, Chromium has "Bill of Rights" at 8 to 30px under a header at -1 to 60px. Its headless shell on Linux makes two rows taller, so the link starts above the viewport and is scrolled clear.',
  },
];
