import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedAlert } =
  createZoomDriver({
    name: "alert",
    labelSelector: ".usa-alert__text",
  });
