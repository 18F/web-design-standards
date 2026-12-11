import { expect } from "vitest";
import { expectBlockTextFits, expectInsideViewport } from "#support/layout.mjs";
import { submitButton } from "#components/usa-validation/validation.mjs";

/**
 * The requirements heading has a line height of 0.9, so the box of its text
 * reaches 4px above and below its own box though nothing clips it. The text
 * check used here allows that and still rejects clipped, hidden or
 * overlapping text.
 */
const textSelector =
  "#validation-example :is(.usa-legend, .usa-alert__heading, .usa-checklist__item, .usa-label)";

/**
 * The submit button is an input, whose value has no text node for the text
 * check to measure. Returns the width its value needs in the button's
 * own font and spacing, and the width of the button's content box.
 */
const buttonValueWidths = (page) =>
  submitButton(page).evaluate((button) => {
    const style = getComputedStyle(button);
    const probe = document.createElement("span");
    for (const property of [
      "fontFamily",
      "fontSize",
      "fontStyle",
      "fontWeight",
      "fontStretch",
      "letterSpacing",
      "wordSpacing",
      "textTransform",
    ])
      probe.style[property] = style[property];
    Object.assign(probe.style, {
      position: "absolute",
      visibility: "hidden",
      whiteSpace: "pre",
    });
    probe.textContent = button.value;
    button.parentElement.append(probe);
    const needed = probe.getBoundingClientRect().width;
    probe.remove();
    return {
      needed: Math.ceil(needed),
      available: Math.floor(
        button.clientWidth -
          Number.parseFloat(style.paddingLeft) -
          Number.parseFloat(style.paddingRight),
      ),
    };
  });

/**
 * Scenario: measure the legend, the requirements heading, each requirement
 * item, the label, the field and the submit button of `field`'s example.
 * Expected: each text is painted, unclipped and apart from the others, every
 * part lies inside the viewport, the button's value fits inside the button,
 * and the page does not scroll horizontally.
 */
export async function expectValidationFits(page, field) {
  const count = field.requirements.length + 3;
  await expectInsideViewport(page, {
    selector: `${textSelector}, #${field.id}, .usa-form .usa-button`,
    count: count + 2,
  });
  await expectBlockTextFits(page, {
    selector: textSelector,
    count,
    noun: "Validation",
  });
  const { needed, available } = await buttonValueWidths(page);
  expect(
    needed,
    `Submit button text needs ${needed}px but the button holds ${available}px`,
  ).toBeLessThanOrEqual(available + 1);
}
