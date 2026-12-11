import { createZoomDriver } from "#support/zoom/driver.mjs";

// Section text shows the zoom on every page, including at 400%, where the
// navigation is hidden.
export const { expectActualZoom, openZoomed: openZoomedInPageNavigation } =
  createZoomDriver({
    name: "in-page-navigation",
    labelSelector: "main p",
  });
