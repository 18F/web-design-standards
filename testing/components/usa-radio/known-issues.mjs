// Known issues in the radio suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "RB-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Radio buttons marked as unavailable can still be selected with the keyboard or by clicking their label.",
    description:
      'packages/usa-radio/src/usa-radio.twig and usa-radio--tile.twig add aria-disabled="true" to the inputs, but nothing blocks activation, so Space, arrow keys and label clicks still change the selection.',
  },
  {
    name: "RB-INVERSE-ERROR-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a dark background, error messages keep their light-background red and are very hard to read.",
    description:
      'packages/usa-error-message/src/styles/_usa-error-message.scss, .usa-error-message keeps color("error-dark") inside the radio-colors("green-80", "green-warm-10v") sample: red-60v (#b50909) against green-80 (#293021): 1.95:1, needs 4.5:1.',
  },
  {
    name: "RB-INVERSE-HINT-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a dark background, hint text keeps its light-background gray and is hard to read.",
    description:
      'packages/usa-hint/src/styles/_usa-hint.scss, .usa-hint keeps color("base") inside the radio-colors("green-80", "green-warm-10v") sample: gray-cool-50 (#71767a) against green-80 (#293021): 2.97:1, needs 4.5:1.',
  },
  {
    name: "RB-RTL-OFFSCREEN-INPUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "On right-to-left pages, the hidden radio inputs make the page scroll horizontally and push labels out of view.",
    description:
      "packages/uswds-core/src/styles/mixins/general/screen-reader.scss, sr-only places .usa-radio__input at left: -999em. A right-to-left page can scroll to that offset: about 17,000px of horizontal scrolling, and keyboard focus scrolls the labels out of view.",
  },
  {
    name: "RB-TILE-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a selected tile radio button, the keyboard focus outline is too faint against the tile's tinted background.",
    description:
      "packages/usa-radio/src/styles/_usa-radio.scss, .usa-radio__input:focus with focus-outline, against the selected tile tint from active-tile-colors in checkbox-and-radio-colors.scss: blue-40v (#2491ff) against primary at 10% (#e5eff6): 2.74:1, needs 3:1.",
  },
  {
    name: "RB-WEBKIT-WRAP",
    kind: "platform-gap",
    environments: ["webkit"],
    summary:
      "In Safari, the arrow keys do not wrap back to the first option when the last option is unavailable.",
    description:
      "WebKit's native radio arrow keys do not wrap past a disabled radio at the end of the group, which the APG radio group pattern expects. USWDS radios are native inputs with no script, so USWDS has no mitigation. Chromium and Firefox wrap natively.",
  },
];
