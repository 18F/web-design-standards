import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The disclaimer's agency link keeps one font size at every width, unlike the
 * required links, which shrink at desktop widths.
 */
export const { expectActualZoom, openZoomed: openZoomedIdentifier } =
  createZoomDriver({
    name: "identifier",
    labelSelector: ".usa-identifier__identity-disclaimer a",
  });
