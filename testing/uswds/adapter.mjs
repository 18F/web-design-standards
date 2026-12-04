// The USWDS design-system adapter, named by package.json's
// accessibilityHarness.adapter. The engine's fixture server serves and loads
// these assets on every page and uses these class names in its shared shell;
// see docs/engine-boundary.md#design-system-adapter.

// Path prefixes and the directories they serve: the built package.
export const assets = { "/assets/": "dist" };

// What every page loads, unless a suite asks for a bare page.
export const stylesheets = ["/assets/css/uswds.css"];
export const scripts = ["/assets/js/uswds.min.js"];

// Where a suite's theme and extra stylesheets find `@use "uswds-core"`.
export const sassLoadPaths = ["packages"];

// The selector of a component's root element, from its short name.
export const componentSelector = (name) => `.usa-${name}`;

// The card the `?layout=card` page holds the example in, and the declarations
// that let its container fill the page's column instead of keeping the card's
// own margin and width.
export const card = {
  container: "usa-card__container",
  body: "usa-card__body",
  containerStyle: "margin:0;max-width:100%",
};
