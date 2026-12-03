import {
  expectInsideViewport,
  expectLabelsOnScreen,
  expectTightLabelsFit,
} from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  expectListOpen,
  linkNames,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * The unstyled story's button sets 15.264px lines for 16.96px text, so its
 * text run is taller than the button although it sits on the button's one
 * line. That button is checked line by line, and the links on their own.
 */
const tightButton = (variant) => variant === "unstyled";

/**
 * The visible button, and with its list open every link, is painted,
 * uncovered, unclipped and inside the viewport, no two overlap, and the page
 * does not scroll horizontally. A list story's list must be open.
 */
export async function expectSelectorFits(page, variant) {
  const button = toggle(page);
  const id = await button.getAttribute("aria-controls");
  const buttonSelector = id
    ? `[aria-controls="${id}"]`
    : "#language-selector-example button";
  if (id) await expectListOpen(button, true);
  await fontsSettled(page);
  const links = id ? `[id="${id}"] a` : null;
  if (!tightButton(variant)) {
    await expectLabelsOnScreen(page, {
      selector: links ? `${buttonSelector}, ${links}` : buttonSelector,
      noun: "Language selector",
      count: links ? 1 + linkNames.length : 1,
    });
    return;
  }
  const buttonLabel = { selector: buttonSelector, count: 1 };
  await expectTightLabelsFit(page, buttonLabel);
  await expectInsideViewport(page, buttonLabel);
  await expectLabelsOnScreen(page, {
    selector: links,
    noun: "Language list",
    count: linkNames.length,
  });
}
