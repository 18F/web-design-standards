// Known issues in the icon suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "IC-FILTER-FIELD-DUPLICATE-CLASS",
    kind: "core-bug",
    environments: "all",
    summary:
      "The icon gallery's filter field repeats its class attribute, so its markup is invalid.",
    description:
      'packages/usa-icon/src/usa-icon.twig gives input#icon-filter class="usa-input" twice. html-validate reports no-dup-attr. Parsers keep the first attribute, so the field still gets its styles.',
  },
  {
    name: "IC-COPY-BUTTON-NAME-MISMATCH",
    kind: "core-bug",
    environments: "all",
    summary:
      "Each copy button in the icon gallery is named Copy icon to clipboard instead of the icon name it shows, so speech users cannot say it.",
    description:
      'packages/usa-icon/src/usa-icon.twig gives every .icon-example button aria-label="Copy icon to clipboard" and hides the span that shows the icon name with aria-hidden, so none of the 243 button names contains its visible text, such as accessibility_new.',
  },
  {
    name: "IC-SIZES-TABLE-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "At 320px wide or 400% browser zoom, the icon sizes table's Pixels column is cut off at the right edge, and the page cannot scroll to it.",
    description:
      "packages/usa-icon/src/usa-icon--sizes/usa-icon--sizes.twig puts table.usa-table.width-full in no usa-table-container--scrollable wrapper, and body overflow-x: hidden in uswds-elements _body.scss stops the page scrolling. At 320px wide and at 400% browser zoom the table is 346 to 354px wide, so every Pixels value, 24px to 72px, ends 16 to 23px past the viewport.",
  },
  {
    name: "IC-LONG-TILE-NAME-OVERFLOW",
    kind: "core-bug",
    environments: ["chromium"],
    summary:
      "In Chrome on Linux, the longest icon name in the icon gallery cannot wrap, so it runs past both edges of its tile.",
    description:
      "As in IC-TILE-NAME-OVERFLOW, packages/usa-icon/src/usa-icon.twig puts each name span in a width-card (160px) button, and a spaceless name cannot wrap. Linux Chromium, where the browser jobs run, hints each glyph to a whole pixel, so sentiment_very_dissatisfied is 169px wide in its 162px tile, 3.5px past each side; Firefox, WebKit and macOS Chromium lay it out 163.8 to 163.9px, under 1px past.",
  },
  {
    name: "IC-TILE-NAME-OVERFLOW",
    kind: "core-bug",
    environments: "all",
    summary:
      "With wider letter and word spacing, long icon names in the icon gallery cannot wrap, so they run past the edges of their tiles.",
    description:
      "packages/usa-icon/src/usa-icon.twig puts each name span in a width-card (160px) button, and a name without spaces cannot wrap. With WCAG text spacing at 1280px, seven names run past their 162px tiles, eight in Chromium on Linux, and sentiment_very_dissatisfied is 209 to 214px wide, 23.4 to 26.1px past each side.",
  },
  {
    name: "IC-SIZES-HEADER-ROW-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The icon sizes table puts its four column headers straight in the table head with no row around them, which HTML does not allow.",
    description:
      "packages/usa-icon/src/usa-icon--sizes/usa-icon--sizes.twig places the Modifier, Icon, Units and Pixels th cells directly in thead with no tr. html-validate reports element-permitted-content four times. Browsers insert an implied row.",
  },
];
