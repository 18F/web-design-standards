import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedLink } =
  createZoomDriver({
    name: "link",
    labelSelector: ".usa-link",
  });
