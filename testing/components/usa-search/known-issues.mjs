// Known issues in the search suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SR-BUTTON-NAME-MISSING-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, the search button has no name for screen readers on narrow screens and in the small search.",
    description:
      "packages/usa-search/src/styles/_usa-search.scss hides .usa-search__submit-icon, the img whose alt names the button, under forced-colors: active and draws a ::before mask with no text instead. .usa-search__submit-text is hidden below mobile-lg and absent from .usa-search--small, so nothing names the button there.",
  },
  {
    name: "SR-SEARCH-FIELD-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "The search button covers the right side of the search field's keyboard focus ring.",
    description:
      "packages/usa-search/src/styles/_usa-search.scss lays .usa-search out as a flex row with the submit button flush against the search input, which has no right border, and the button, painted after the input, covers the right side of the input's focus outline. Measured in Chromium, Firefox and WebKit at 320px, 768px and 1280px in the default, big and small search, with and without forced colors.",
  },
];
