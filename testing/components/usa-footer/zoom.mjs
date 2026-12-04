import { createZoomDriver } from "#support/zoom/driver.mjs";

// The Return to top link keeps one font size at every width.
export const { expectActualZoom, openZoomed: openZoomedFooter } =
  createZoomDriver({
    name: "footer",
    labelSelector: ".usa-footer__return-to-top a",
  });
