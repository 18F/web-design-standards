// Known issues in the prose suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "PR-STYLE-ELEMENT-IN-BODY",
    kind: "core-bug",
    environments: "all",
    summary:
      "The prose example puts a style element inside the page body, where HTML allows one only in the document head.",
    description:
      "packages/usa-type-setting/src/usa-type-setting.twig, which packages/usa-prose/src/usa-prose.twig includes, ends with `<style scoped>` for `.example-spacing *` after the example section, the same cause as TY-STYLE-ELEMENT-IN-BODY. HTML permits style only where metadata content is expected and `scoped` is obsolete, so the served page has 1 element-permitted-content error, needs 0.",
  },
  {
    name: "PR-TABLE-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a screen 320px wide the prose table is wider than the screen, and its last column is cut off with no way to scroll to it.",
    description:
      "usa-type-setting.twig, which usa-prose.twig includes, puts the table straight in `.usa-prose` with no `.usa-table-container--scrollable`, as in TY-TABLE-CLIPPED. `.usa-prose > table` (usa-table mixin, uswds-core table.scss) pads cells 0.5rem 1rem, so it is at least 341px wide: it ends at 357px of 320px, 414px with text spacing, and body `overflow-x: hidden` (uswds-elements _body.scss) clips it.",
  },
];
