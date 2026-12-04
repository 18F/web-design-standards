// Known issues in the tag suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TG-WRAPPED-TEXT-GLYPH",
    kind: "core-bug",
    environments: "all",
    summary:
      "When a long tag wraps, each line's background covers the bottom of the line above, cutting off commas and letter tails.",
    description:
      "packages/usa-tag/src/styles/_usa-tag.scss sets no line-height on .usa-tag or .usa-tag--big, so the tag inherits 1.15 from the page, while each line's background spans the font's content area plus 1px of padding. Each line covers the bottom 2.6 to 3.6px of the line above (default) or 4.5px (big), where commas, Q tails and cedillas sit: needs 0px.",
  },
];
