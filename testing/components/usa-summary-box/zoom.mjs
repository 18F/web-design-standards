import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedSummaryBox } =
  createZoomDriver({
    name: "summary-box",
    labelSelector: ".usa-summary-box__link",
  });
