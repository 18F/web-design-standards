// Known issues in the date picker suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "DP-MONTH-YEAR-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the month and year views, screen readers are not told which month or year is the one currently shown.",
    description:
      "packages/usa-date-picker/src/index.js (displayMonthSelection and displayYearSelection) sets aria-selected on each month and year <button>. The button role does not support aria-selected, so the state is dropped from the accessibility tree and axe reports aria-allowed-attr.",
  },
  {
    name: "DP-RANGE-SUGGESTION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "A typed date outside the allowed dates gets the same generic error as a mistyped date and never says which dates are allowed.",
    description:
      'packages/usa-date-picker/src/index.js: isDateInputInvalid treats a date outside data-min-date and data-max-date as invalid, and validateDateInput sets the same VALIDATION_MESSAGE, "Please enter a valid date", with no range. Nothing else on the page states the allowed dates.',
  },
  {
    name: "DP-CALENDAR-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on calendar dates and buttons is too faint against their fill to find easily.",
    description:
      "packages/usa-date-picker/src/styles/_usa-date-picker.scss gives focused dates, months and years a 2px blue-warm-80v ring, but the more specific button:not([disabled]):focus rule in packages/uswds-elements/src/styles/_focus.scss paints a 4px #2491ff ring: 2.8:1 against base-lightest (#f0f0f0), 2.5:1 against blue-10v (#cfe8ff) within-range dates and 2.1:1 against primary-vivid (#0050d8), needs 3:1.",
  },
  {
    name: "DP-ICON-FOCUS-CLIPPED-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, the keyboard focus outline on the calendar toggle and month and year arrows is cut off.",
    description:
      "packages/usa-date-picker/src/styles/_usa-date-picker.scss paints the toggle and navigation icons with add-color-icon under forced-colors: active, an SVG mask on the button itself, and the mask also clips the buttons' inset focus ring.",
  },
  {
    name: "DP-ADJACENT-MONTH-CONTRAST",
    kind: "core-bug",
    environments: ["webkit"],
    summary:
      "In Safari, dates from the previous and next month look almost the same as dates in the shown month.",
    description:
      "packages/usa-date-picker/src/styles/_usa-date-picker.scss colors .usa-date-picker__calendar__date--previous-month and --next-month gray-warm-60 (#5d5d52) but current-month dates keep the browser button color. WebKit paints 80% black (#303030): 1.98:1 apart, needs 3:1. Chromium and Firefox paint black (#000000): 3.1:1.",
  },
];
