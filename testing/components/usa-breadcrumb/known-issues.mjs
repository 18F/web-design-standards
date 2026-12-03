// Known issues in the breadcrumb suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "BC-COLLAPSED-LINK-FOCUS-HIDDEN",
    kind: "core-bug",
    environments: "all",
    summary:
      "On narrow screens, keyboard focus lands on breadcrumb links hidden off screen, so users cannot see where focus is.",
    description:
      "Below 480px packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss gives .usa-breadcrumb__list-item the sr-only mixin, left: -999em, and restores only :nth-last-child(2). The other links stay in the Tab order: at 320px Tab focuses Home and Federal Contracting at x -16943 (Firefox -16952), so their focus rings paint nowhere in the viewport.",
  },
  {
    name: "BC-TRUNCATE-CURRENT-PAGE-CUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "The truncate breadcrumb cuts off the current page name, and on narrow screens part of a link, with an ellipsis when the trail does not fit.",
    description:
      "From 480px packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss gives .usa-breadcrumb--truncate .usa-breadcrumb__list white-space: nowrap, overflow: hidden and text-overflow: ellipsis, a variant its comment calls opt-in. On the 608px test page the list clips at 628px while the current page runs to 1119px, at 125% to 200% zoom too. At 480px it cuts the third link at 464px of 478px.",
  },
  {
    name: "BC-ICON-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode the arrows between breadcrumb links and the back arrow shown on narrow screens disappear.",
    description:
      "place-icon draws the separators (.usa-breadcrumb__list-item:not(:last-child)::after) and the back arrow (.usa-breadcrumb__link::before) with add-color-icon in packages/uswds-core/src/styles/mixins/general/icon.scss: a background color under a mask, with no forced-colors rule. Forced colors paint it in the page color: 0 changed pixels, against at least 26 without them.",
  },
  {
    name: "BC-RTL-OFFSCREEN-LINK",
    kind: "core-bug",
    environments: "all",
    summary:
      "On right-to-left pages on narrow screens, Tab to a hidden breadcrumb link scrolls the whole page horizontally out of view.",
    description:
      "packages/uswds-core/src/styles/mixins/general/screen-reader.scss, sr-only places the collapsed .usa-breadcrumb__list-item elements at left: -999em, inside a right-to-left page's scroll range. Body overflow-x: hidden stops users scrolling there, but at 320px Tab to Home scrolls the page 16943px (Firefox 16952), out of view of the heading and parent link, until Tab reaches the parent link.",
  },
  {
    name: "BC-WRAP-FOCUS-OBSCURED-FORCED-COLORS",
    kind: "core-bug",
    environments: ["chromium", "firefox", "windows-contrast"],
    summary:
      "In high-contrast mode, when the breadcrumb wraps, the line below covers the bottom of the keyboard focus outline on the links above it.",
    description:
      "packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss sets .usa-breadcrumb__list-item inline-block with no space between wrapped lines, so a link's 4px outline extends 2px into the next line. Under forced colors Chromium and Firefox paint that line's text backplate over it: at 1280px the current page's line covers the bottom of each link's outline. WebKit paints no backplate.",
  },
];
