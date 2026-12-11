import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig files. Do not repair their markup here. */
const templates = {
  single: "packages/usa-select/src/usa-select.twig",
  multiple:
    "packages/usa-select/src/test/test-patterns/usa-select--multiple.twig",
};

/** Upstream stories, one per `usa-select.stories.js` export, with their args. */
const stories = {
  default: { template: "single", args: {} },
  disabled: { template: "single", args: { disabled_state: "disabled" } },
  "aria-disabled": {
    template: "single",
    args: { disabled_state: "aria-disabled" },
  },
  multiple: { template: "multiple", args: { multiple: true, size: 0 } },
};

export const variants = Object.keys(stories);
/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["review"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown select variant: ${variant}`);
  const { template, args } = stories[variant];
  return Twig.twig({
    data: await readFile(templates[template], "utf8"),
  }).render(args);
}

/**
 * A consumer request form: the shipped select picks an option, and a review
 * step lets a person check and change it before the binding confirmation.
 */
async function reviewMarkup() {
  const form = (await rawMarkupFor("default"))
    .replace(
      '<form class="usa-form">',
      '<form class="usa-form" id="request-form">',
    )
    .replace(
      "</form>",
      '<button type="submit" class="usa-button">Review request</button></form>',
    );
  return `${form}
    <section id="request-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review request</h2><p id="request-summary"></p><button type="button" class="usa-button" id="edit-request">Change request</button><button type="button" class="usa-button" id="confirm-request">Confirm request</button></section>
    <p id="request-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return reviewMarkup();
  return rawMarkupFor(variant);
}

/** Records each confirmed choice from the form data instead of sending it. */
const consumerScript = `
  const form = document.querySelector('#request-form');
  window.submissions = [];
  if (form) {
    const review = document.querySelector('#request-review');
    const summary = document.querySelector('#request-summary');
    const receipt = document.querySelector('#request-receipt');
    const select = form.querySelector('select');
    form.addEventListener('submit', event => {
      event.preventDefault();
      summary.textContent = 'Choice: ' + select.selectedOptions[0].text + '.';
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-request').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      select.focus();
    });
    document.querySelector('#confirm-request').addEventListener('click', () => {
      window.submissions.push(new FormData(form).get('options'));
      receipt.textContent = 'Request confirmed. ' + summary.textContent;
      review.hidden = true;
    });
  }
`;

// The native prerequisite page is a bare HTML select without USWDS assets. It
// proves the reader reaches an ordinary select before component tests.
const prerequisiteMarkup =
  '<label for="probe">Reader keyboard prerequisite</label><select id="probe"><option value="first">First</option><option value="second">Second</option></select>';

export function startFixtureServer() {
  return startServer({
    name: "select",
    title: "Select accessibility test",
    heading: "Select test",
    plural: "selects",
    stickyHeading: "Request form",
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
