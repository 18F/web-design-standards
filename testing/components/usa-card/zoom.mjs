import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedCard,
} = createZoomDriver({
  name: "card",
  labelSelector: ".usa-card__heading",
});
