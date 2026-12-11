// Known issues in the date range picker suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "DR-RANGE-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers hear only one end of the chosen range as selected, although the calendar highlights both ends the same way.",
    description:
      "packages/usa-date-picker/src/index.js: generateDateHtml adds --selected and aria-selected true to the calendar's own date and --range-date, with aria-selected false, only to the paired picker's date. packages/usa-date-picker/src/styles/_usa-date-picker.scss styles &--range-date in the same rule as &--selected, so both ends look chosen while the other end reads as not selected.",
  },
  {
    name: "DR-WITHIN-RANGE-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The highlight on dates inside the chosen range is too faint to tell apart from ordinary dates without seeing color.",
    description:
      "packages/usa-date-picker/src/styles/_usa-date-picker.scss fills .usa-date-picker__calendar__date--within-range blue-10v (#cfe8ff) and ordinary dates keep base-lightest (#f0f0f0): 1.1:1 apart, needs 3:1. The within-range state has no border, text or shape change to stand in, so the fill alone shows the range.",
  },
  {
    name: "DR-WITHIN-RANGE-CONTRAST-FORCED-COLORS",
    kind: "core-bug",
    environments: ["firefox"],
    summary:
      "In high-contrast mode in Firefox, the border marking dates inside the chosen range is too faint against their fill.",
    description:
      "packages/usa-date-picker/src/styles/_usa-date-picker.scss borders .usa-date-picker__calendar__date--within-range in Highlight under forced-colors: active, while forced colors fill the button with ButtonFace, a pair no palette has to keep apart. Firefox paints Highlight (#3399ff) on ButtonFace (#e9e9ed): 2.4:1, needs 3:1. Chromium paints a dark border on white.",
  },
];
