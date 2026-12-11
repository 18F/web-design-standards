import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedProse } =
  createZoomDriver({
    name: "prose",
    labelSelector: ".usa-prose > p",
  });
