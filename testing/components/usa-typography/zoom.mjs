import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedTypography } =
  createZoomDriver({
    name: "typography",
    labelSelector: "#typography-example p",
  });
