import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The sentinel after the example keeps the browser's default button font at
 * every width, so it shows the zoom factor in every story, including the
 * in-header one, whose visible copy changes at the header breakpoint.
 */
export const { expectActualZoom, openZoomed: openZoomedLanguageSelector } =
  createZoomDriver({
    name: "language-selector",
    labelSelector: "#after-language-selector",
  });
