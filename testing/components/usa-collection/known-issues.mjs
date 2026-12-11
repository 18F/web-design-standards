// Known issues in the collection suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "CL-VOICEOVER-UNSTYLED-LIST",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the collection is read as separate lines of text, not as a list of items.",
    description:
      'packages/usa-collection/src/styles/_usa-collection.scss gives .usa-collection__item list-style-type: none through the unstyled-list mixin, so no item shows a marker. WebKit then drops the list role unless the list has an explicit role="list", and VoiceOver read the list suite’s plain-HTML probe the same way. Adding role="list" would keep it. NVDA and the other browsers keep it.',
  },
  {
    name: "CL-WRAPPED-TITLE-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: ["firefox"],
    summary:
      "In Firefox, the keyboard focus outline on a title that wraps runs between its lines, where it is too faint against the title’s underline.",
    description:
      "packages/usa-collection/src/styles/_usa-collection.scss sets .usa-collection__heading in $theme-collection-header-typeset (23px line boxes, 23.5px apart). Firefox draws the 4px uswds-elements [href]:focus outline around each line box, abutting the line above’s underline: blue-40v (#2491ff) against primary (#005ea2): 2.1:1, needs 3:1. The underline makes up over 5% of the ring’s edge only at 320px.",
  },
];
