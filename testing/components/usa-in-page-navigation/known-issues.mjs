// Known issues in the in-page navigation suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "IP-CURRENT-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The navigation shows which section is on screen only by its look, so screen readers are not told which link is current.",
    description:
      "setActive in packages/usa-in-page-navigation/src/index.js marks the link for the section in view with the usa-current class only. Neither it nor createInPageNav sets aria-current or adds text naming the current link.",
  },
  {
    name: "IP-CURRENT-BAR-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode the bar marking the current link disappears, so nothing shows which section is on screen.",
    description:
      "The nav-list mixin in packages/uswds-core/src/styles/mixins/general/nav-list.scss marks .usa-current with a left add-bar. add-bar in packages/uswds-core/src/styles/mixins/general/add-bar.scss gives only top and bottom bars a forced-colors ButtonText background, so forced colors paint the left bar in the page color: 0 changed pixels in Chromium and Firefox.",
  },
  {
    name: "IP-SUBSECTION-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The navigation shows which links are subsections only by bold text on the section links, so screen readers hear one flat list.",
    description:
      "createInPageNav in packages/usa-in-page-navigation/src/index.js puts every heading's link in one flat ul and marks top-level links only with the usa-in-page-nav__item--primary class, which sets bold weight. No nesting, level or text exposes which section an h3 link belongs to.",
  },
];
