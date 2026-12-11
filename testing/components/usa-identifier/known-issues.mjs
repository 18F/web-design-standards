// Known issues in the identifier suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "ID-WEBKIT-COLUMN-FOCUS-RING",
    kind: "platform-gap",
    environments: ["webkit"],
    summary:
      "In Safari, a required link that starts a column loses the top edge of its keyboard focus outline, which is drawn under the column before.",
    description:
      "packages/usa-identifier/src/styles/_usa-identifier.scss sets .usa-identifier__required-links-list column-count: 2 at tablet, 4 at desktop. Linux WebKit draws the top outline edge of a column-starting link under the prior column: at 1280px in columns 3 and 4, at 640px for the fourth link, which focus moves to column 2. Plain HTML does too, Chromium and Firefox do not. Padding-top fixes 1280px only.",
  },
];
