// Known issues in the typography suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TY-STYLE-ELEMENT-IN-BODY",
    kind: "core-bug",
    environments: "all",
    summary:
      "The type setting and fonts examples put a style element inside the page body, where HTML allows one only in the document head.",
    description:
      "packages/usa-type-setting/src/usa-type-setting.twig, usa-type-setting--headings.twig and packages/usa-fonts/src/usa-fonts.twig end with `<style scoped>` after the example. HTML permits style only where metadata content is expected and `scoped` is obsolete, so each served page has 1 element-permitted-content error, needs 0.",
  },
  {
    name: "TY-FONT-HEADING-TT-ELEMENT",
    kind: "core-bug",
    environments: "all",
    summary:
      "Each typeface heading in the fonts example shows its class name in an obsolete HTML element.",
    description:
      "packages/usa-fonts/src/usa-fonts.twig wraps `.font-family-{{ face.id }}` in `<tt>` inside each `h4.usa-heading-alt`. HTML made tt obsolete, so it is not permitted as phrasing content, and the fonts story's two typefaces give 2 element-permitted-content errors, needs 0.",
  },
  {
    name: "TY-TABLE-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a screen 320px wide the example table is too wide, and the right edge of its last column is cut off with no way to scroll to it.",
    description:
      "packages/usa-type-setting/src/usa-type-setting.twig and usa-type-setting--headings.twig put the table in `.usa-prose` with no `.usa-table-container--scrollable`. The usa-table mixin (uswds-core table.scss) pads cells 0.5rem 1rem, so at 320px in macOS Chromium the table is 341px wide and 1776 ends at 324px, past the edge where body `overflow-x: hidden` (uswds-elements/_body.scss) clips it.",
  },
];
