// Known issues in the button group suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "BG-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Buttons in a group marked as unavailable still respond when pressed or clicked.",
    description:
      'packages/usa-button-group/src/usa-button-group.twig adds aria-disabled="true" to native type="button" buttons in the default and segmented groups, but nothing blocks activation: Enter, Space and a click each still dispatch a click. The group ships no script and the buttons are .usa-button elements, so one guard in packages/usa-button/src/index.js fixes this entry and BT-ARIA-DISABLED.',
  },
  {
    name: "BG-CURRENT-FILL-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, the selected segment looks the same as the others.",
    description:
      "In forced colors the filled Map segment and the outline segments take the same system colors: Map and Hybrid differ in lightness by 1.00:1 in Chromium and 1.21:1 in Firefox, against 3:1. packages/usa-button/src/styles/_usa-button.scss only adds a border in forced colors, and _usa-button-group.scss has no forced-colors rule.",
  },
  {
    name: "BG-CURRENT-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers do not say which segment is selected, which sighted users see from its fill.",
    description:
      "packages/usa-button-group/src/usa-button-group.twig fills the first group's Map segment and outlines Hybrid and Satellite, but sets no aria-pressed, aria-current or other state, so the chosen segment is exposed as a plain button like the others.",
  },
  {
    name: "BG-SEGMENTED-ROW-CUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a narrow screen, a segmented group with wide buttons runs off the edge of the page.",
    description:
      "packages/usa-button-group/src/styles/_usa-button-group.scss keeps .usa-button-group--segmented a nowrap row at every width, and a segment cannot shrink below its longest word. At 320px wide the big Satellite segment ends at 355 to 362px and the nested pair's Nested Button at 376 to 393px, depending on the browser's font rendering, past the 320px edge.",
  },
];
