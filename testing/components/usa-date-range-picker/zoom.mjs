import { createZoomDriver } from "#support/zoom/driver.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";

export const { expectActualZoom, openZoomed: openZoomedDateRangePicker } =
  createZoomDriver({
    name: "date-range-picker",
    labelSelector: "#event-date-start-label",
    contextOptions,
    preparePage,
  });
