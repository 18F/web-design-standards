import { createZoomDriver } from "#support/zoom/driver.mjs";

// The multiple sign-in pages have no label, so their first link, a sign-in
// option, shows that zoom reached the page.
export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedForm,
} = createZoomDriver({
  name: "form",
  labelSelector: "#form-example :is(label, a)",
});
