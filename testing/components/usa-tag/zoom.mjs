import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedTag } = createZoomDriver(
  {
    name: "tag",
    labelSelector: ".usa-tag",
  },
);
