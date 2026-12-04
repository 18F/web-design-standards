import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig file. Do not repair its behavior here. */
const template = "packages/usa-range/src/usa-range.twig";

/** The story file's default args, shared by every story. */
const storyDefaults = { min: 0, max: 100, step: 10 };

/** Upstream stories, one per `usa-range.stories.js` export. */
const stories = {
  default: { text_unit: "", text_preposition: "" },
  disabled: { disabled_state: "disabled" },
  "aria-disabled": { disabled_state: "aria-disabled" },
};

/**
 * The default story with the documented unit and preposition options, as in
 * the upstream sr-callout specs.
 */
const options = {
  unit: { text_unit: "percent", text_preposition: "" },
  preposition: { text_unit: "", text_preposition: "de" },
};
const parameters = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["review"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown range slider variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render({
    ...storyDefaults,
    ...parameters[variant],
  });
}

/**
 * A consumer donation form: the shipped slider sets an amount, and a review
 * step lets a person check and change it before the binding confirmation.
 */
async function reviewMarkup() {
  const form = (await rawMarkupFor("default"))
    .replace(
      '<form class="usa-form">',
      '<form class="usa-form" id="pledge-form">',
    )
    .replace(
      "</form>",
      '<button type="submit" class="usa-button">Review pledge</button></form>',
    );
  return `${form}
    <section id="pledge-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review pledge</h2><p id="pledge-summary"></p><button type="button" class="usa-button" id="edit-pledge">Change pledge</button><button type="button" class="usa-button" id="confirm-pledge">Confirm pledge</button></section>
    <p id="pledge-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return reviewMarkup();
  return rawMarkupFor(variant);
}

/**
 * Records each confirmed pledge value instead of sending it. The shipped
 * slider has no name, so the form data would be empty.
 */
const consumerScript = `
  const form = document.querySelector('#pledge-form');
  window.submissions = [];
  if (form) {
    const review = document.querySelector('#pledge-review');
    const summary = document.querySelector('#pledge-summary');
    const receipt = document.querySelector('#pledge-receipt');
    const slider = document.querySelector('#usa-range');
    form.addEventListener('submit', event => {
      event.preventDefault();
      summary.textContent = 'Pledge: ' + slider.value + ' of ' + slider.max + '.';
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-pledge').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      slider.focus();
    });
    document.querySelector('#confirm-pledge').addEventListener('click', () => {
      window.submissions.push(slider.value);
      receipt.textContent = 'Pledge confirmed. ' + summary.textContent;
      review.hidden = true;
    });
  }
`;

// The native prerequisite page is a bare HTML slider without USWDS assets. It
// proves the reader can operate an ordinary range input before component tests.
const prerequisiteMarkup =
  '<label for="probe">Reader keyboard prerequisite</label><input type="range" id="probe" min="0" max="100" step="10" value="20">';

export function startFixtureServer() {
  return startServer({
    name: "range-slider",
    title: "Range slider accessibility test",
    heading: "Range slider test",
    plural: "range sliders",
    stickyHeading: "Pledge form",
    consumerScript,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return { markup: prerequisiteMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
