// Known issues in the range slider suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "RS-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Range sliders marked as unavailable still change value with the arrow keys or a click on the track.",
    description:
      'packages/usa-range/src/usa-range.twig adds aria-disabled="true" to the input, but nothing blocks input: rangeEvents in packages/usa-range/src/index.js only updates aria-valuetext and the visible .usa-range__value text on change, so keys and clicks still move the slider and both readouts.',
  },
  {
    name: "RS-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable range sliders look only slightly grayer than available ones.",
    description:
      "packages/usa-range/src/styles/_usa-range.scss, .usa-range:disabled with u-disabled on the track and thumb: only the fill changes, base-lightest (#f0f0f0) against disabled-lighter (#c9c9c9): 1.45:1, needs 3:1. The base-darker border and the label stay the same.",
  },
  {
    name: "RS-WEBKIT-TOUCH-CHANGE",
    kind: "platform-gap",
    environments: ["webkit-touch"],
    summary:
      "In emulated Safari on a phone, a tap on the slider track moves the thumb, but the shown number and the spoken value keep the old value.",
    description:
      "Measured in Playwright WebKit touch emulation, macOS and Linux builds: a tap that moves a range input fires input but no change event. rangeEvents in packages/usa-range/src/index.js updates aria-valuetext and .usa-range__value only on change, so both go stale. Listening to input too would mitigate it. Chromium touch emulation and every desktop browser fire change.",
  },
];
