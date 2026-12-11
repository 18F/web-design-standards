import { fontsSettled } from "#support/isolation.mjs";
import {
  expectInsideViewport,
  expectLabelsOnScreen,
  expectTightLabelsFit,
} from "#support/layout.mjs";
import { isDesktopLayout, toggle } from "#components/usa-banner/assertions.mjs";

const inExample = (labels) =>
  labels.map((label) => `#banner-example ${label}`).join(", ");

/**
 * The banner's visible text: its header text; from tablet up the button's
 * text, and below it the header action that stands in for the visually
 * hidden button text until the guidance opens; and with the guidance open,
 * both guidance paragraphs. Each is painted, unclipped and inside the
 * viewport, no two overlap, and the page does not scroll horizontally. The
 * header text and header action set 14.08px lines for 12.8px text, so their
 * text runs are taller than their lines and they are checked line by line,
 * and the header action's chevron makes its one line taller than that, so
 * each may be taller than its lines. Below tablet width the transparent
 * button lies across the whole header, over both, by design.
 */
export async function expectBannerFits(page) {
  await fontsSettled(page);
  const open = (await toggle(page).getAttribute("aria-expanded")) === "true";
  const desktop = await isDesktopLayout(page);
  const tight = [".usa-banner__header-text"];
  if (!desktop && !open) tight.push(".usa-banner__header-action");
  const tightLabels = {
    selector: inExample(tight),
    count: tight.length,
    overlay: desktop ? undefined : ".usa-banner__button",
    tallLines: true,
  };
  await expectTightLabelsFit(page, tightLabels);
  await expectInsideViewport(page, tightLabels);
  const labels = [];
  if (desktop) labels.push(".usa-banner__button-text");
  if (open) labels.push(".usa-banner__content p");
  if (!labels.length) return;
  await expectLabelsOnScreen(page, {
    selector: inExample(labels),
    noun: "Banner",
    count: labels.length + (open ? 1 : 0),
  });
}
