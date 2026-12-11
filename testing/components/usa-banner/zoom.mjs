import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The sentinel after the banner keeps the browser's default button font at
 * every width, so it shows the zoom factor in every story, although the
 * banner's own text changes size at its tablet breakpoint.
 */
export const { expectActualZoom, openZoomed: openZoomedBanner } =
  createZoomDriver({
    name: "banner",
    labelSelector: "#after-banner",
  });
