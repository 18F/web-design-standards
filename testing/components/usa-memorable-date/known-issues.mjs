// Known issues in the memorable date suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "MM-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Memorable date fields marked as unavailable still take a typed month, day and year.",
    description:
      'packages/usa-memorable-date/src/usa-memorable-date.twig adds aria-disabled="true" to the month select and the day and year inputs for disabled_state "aria-disabled", but nothing makes them read-only, so type-ahead still selects a month and typing still fills the day and year.',
  },
  {
    name: "MM-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable memorable date fields look only slightly grayer than available ones.",
    description:
      "packages/usa-input/src/styles/_usa-input.scss and packages/usa-select/src/styles/_usa-select.scss, &:disabled with u-disabled: fills turn disabled-lighter, white (#ffffff) against #c9c9c9: 1.66:1, and the month select's text and a typed day or year turn disabled-dark, ink (#1b1b1b) against #454545: 1.80:1. Each needs 3:1, and the base-dark (#565c65) borders, legend and labels stay the same.",
  },
  {
    name: "MM-PURPOSE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The birth date fields do not tell browsers what they ask for, so autofill cannot offer the user's own birth date.",
    description:
      'packages/usa-memorable-date/src/usa-memorable-date.twig always renders the legend "Date of Birth" but no autocomplete attribute, and takes no parameter for one, so the fields cannot declare bday-month, bday-day and bday-year.',
  },
];
