// Known issues in the side navigation suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SN-CURRENT-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The side navigation shows which page is current only by its look, so screen readers are not told which link is current.",
    description:
      "The sidenav_list macro in packages/usa-sidenav/src/usa-sidenav.twig marks the current link with the usa-current class only, and the side navigation has no script that sets aria-current.",
  },
  {
    name: "SN-LINK-FOCUS-CLIPPED",
    kind: "core-bug",
    environments: ["chromium", "firefox", "webkit"],
    summary:
      "In a grid container on a narrow screen, the keyboard focus outline on each link is cut off at the left and right edges of the screen.",
    description:
      "Below the tablet breakpoint packages/usa-sidenav/src/styles/_usa-sidenav.scss gives .grid-container .usa-sidenav margin-x -1rem, which cancels the container's 1rem padding. At 320px each link spans the full viewport, 0 to 320px, and its 4px outline at offset 0 falls outside it on the left and right.",
  },
];
