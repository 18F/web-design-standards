import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedAccordion } =
  createZoomDriver({
    name: "accordion",
    labelSelector: ".usa-accordion__button",
  });
