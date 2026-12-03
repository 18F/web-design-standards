// Known issues in the summary box suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SB-LINK-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on each summary box link is too faint against the box's light blue background.",
    description:
      "packages/uswds-elements/src/styles/_focus.scss, `[href]:focus`: the `$theme-focus-color` outline (offset 0) on `.usa-summary-box__link` sits on the `$theme-summary-box-background-color` fill from _usa-summary-box.scss. blue-40v (#2491ff) against info-lighter (#e7f6f8): 2.88:1, needs 3:1.",
  },
];
