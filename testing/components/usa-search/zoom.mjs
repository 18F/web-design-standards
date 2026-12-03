import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The sentinel after the example keeps the browser's default button font at
 * every width, so it shows the zoom factor in every story.
 */
export const { expectActualZoom, openZoomed: openZoomedSearch } =
  createZoomDriver({ name: "search", labelSelector: "#after-search" });
