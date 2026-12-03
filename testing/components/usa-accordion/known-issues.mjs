// Known issues in the accordion suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "AC-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on an accordion button is too faint against the button's light gray background.",
    description:
      "packages/usa-accordion/src/styles/_usa-accordion.scss declares no outline for `.usa-accordion__button`; the ring is the global `button:not([disabled]):focus` rule in packages/uswds-elements/src/styles/_focus.scss, the `$theme-focus-color` outline at offset 0, which borders the `$theme-accordion-button-background-color` fill. blue-40v (#2491ff) against base-lightest (#f0f0f0): 2.81:1, needs 3:1.",
  },
];
