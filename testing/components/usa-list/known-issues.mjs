// Known issues in the list suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "LS-VOICEOVER-UNSTYLED-LIST",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, a list shown without bullets is read as separate lines of text, not as a list.",
    description:
      'packages/usa-list/src/styles/_usa-list.scss gives .usa-list--unstyled list-style-type: none through the unstyled-list mixin. WebKit then drops the list role unless the list has an explicit role="list", and VoiceOver reads the plain-HTML probe the same way. Adding role="list" to the unstyled list would keep the role. NVDA and the other browsers keep it.',
  },
];
