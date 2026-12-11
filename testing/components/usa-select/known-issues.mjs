// Known issues in the select suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SL-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Selects marked as unavailable still change their choice with the keyboard.",
    description:
      'packages/usa-select/src/usa-select.twig adds aria-disabled="true" to the select, and _usa-select.scss grays it with u-disabled, but nothing makes it read-only, so a typed letter still changes the chosen option.',
  },
  {
    name: "SL-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable selects look only slightly grayer than available ones.",
    description:
      "packages/usa-select/src/styles/_usa-select.scss, &:disabled and &[aria-disabled=true] with the uswds-core u-disabled mixin: the fill goes from white (#ffffff) to disabled-lighter (#c9c9c9), 1.66:1, and the text from ink (#1b1b1b) to disabled-dark (#454545), 1.80:1, needing 3:1. The base-dark border stays the same.",
  },
  {
    name: "SL-OPTION-TARGET-SIZE",
    kind: "core-bug",
    environments: ["chromium", "webkit"],
    summary:
      "In the list that allows several choices, each option row is shorter than the 24 pixel minimum and sits directly on the next.",
    description:
      "packages/usa-select/src/styles/_usa-select.scss: .usa-select extends %block-input-general for the input font size and line height, and &[multiple] adds no option padding, so rows are one line box: 23px tall and touching in Chromium and WebKit, with no 24 by 24 square and meeting spacing circles. Firefox pads each row to 26px.",
  },
  {
    name: "SL-LONG-OPTION-CUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "A long option in the list that allows several choices is cut off at the edge of the list.",
    description:
      "packages/usa-select/src/styles/_usa-select.scss, .usa-select option sets overflow: hidden and text-overflow: ellipsis, and _usa-form.scss caps .usa-form at units(mobile), 320px, from 480px (mobile-lg) up and the viewport below, so the multiple pattern's long option is never painted whole: its 349 to 364px of text gets 306px, 278px at 320px wide. Chromium and WebKit add an ellipsis, Firefox clips.",
  },
  {
    name: "SL-FOCUS-HIDDEN-FORCED-COLORS",
    kind: "core-bug",
    environments: ["firefox"],
    summary:
      "In Firefox forced colors, the focused select paints no focus ring and its text disappears.",
    description:
      "packages/usa-select/src/styles/_usa-select.scss, .usa-select:-moz-focusring sets color: transparent and repaints the text as a black text-shadow. Forced colors drop the shadow and keep the transparent color, which the outline also takes, so focus leaves the value, the options and the ring unpainted.",
  },
  {
    name: "SL-VOICEOVER-TYPEAHEAD-SILENT",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, typing a letter on a closed select changes the chosen option without announcing it.",
    description:
      "After the pass-through key and a typed letter, Safari chooses the matching option, focus stays on the select and VoiceOver's cursor reads the new option, but nothing is spoken within a capture held open three seconds. The plain HTML probe at /native-prerequisite in testing/components/usa-select/fixture.mjs is silent the same way as the USWDS select, which ships no script for it.",
  },
];
