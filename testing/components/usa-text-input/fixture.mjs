import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig files. Do not repair their markup here. */
const templates = {
  input: "packages/usa-input/src/usa-input.twig",
  showcase: "packages/usa-input/src/usa-input--showcase.twig",
};

/**
 * Upstream stories, one per `usa-input.stories.js` export, with their args.
 * `default` is the Input story, the story file's default state.
 */
const stories = {
  default: { template: "input", args: { state: "default" } },
  disabled: { template: "input", args: { state: "disabled" } },
  "aria-disabled": { template: "input", args: { state: "aria-disabled" } },
  error: { template: "input", args: { state: "error" } },
  showcase: { template: "showcase", args: {} },
};

/**
 * The Input story with documented options no story sets: the success state
 * from the `state` control, and the narrowest width modifier from the
 * utility classes control. The control's `focus` state is not one: it only
 * adds `usa-focus`, which paints a fixed ring for the documentation, the
 * showcase's `input-focus` field carries that markup, and the focus checks
 * measure the ring real keyboard focus paints.
 */
const options = {
  success: { template: "input", args: { state: "success" } },
  "width-2xs": {
    template: "input",
    args: { state: "default", utilities: "usa-input--2xs" },
  },
};
const parameters = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["review"];

/**
 * The errors the review example shows for a field with no letter or number,
 * by field id. Each names the field and says what to enter.
 */
export const reviewErrors = {
  "input-type-text": "Enter at least one letter or number in Text input label.",
  "input-type-textarea":
    "Enter at least one letter or number in Text area label.",
};

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown text input variant: ${variant}`);
  const { template, args } = parameters[variant];
  return Twig.twig({
    data: await readFile(templates[template], "utf8"),
  }).render(args);
}

/**
 * A consumer form that sends a short and a long text: the shipped default
 * rendering gets a required note, a form group around each label and field, a
 * submit button and a review step, so a person can check and correct the text
 * before sending it. The fields are marked required, and the consumer shows
 * the shipped error state itself.
 */
async function reviewMarkup() {
  const dom = new JSDOM(await rawMarkupFor("default"));
  const { document } = dom.window;
  const form = document.createElement("form");
  form.className = "usa-form";
  form.id = "review-form";
  form.setAttribute("novalidate", "");
  const note = document.createElement("p");
  note.id = "required-note";
  note.textContent = "All fields are required.";
  form.append(note);
  for (const field of document.querySelectorAll(".usa-input, .usa-textarea")) {
    const group = document.createElement("div");
    group.className = "usa-form-group";
    field.required = true;
    group.append(document.querySelector(`label[for="${field.id}"]`), field);
    form.append(group);
  }
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "usa-button";
  submit.textContent = "Review text";
  form.append(submit);
  const rendered = form.outerHTML;
  dom.window.close();
  return `${rendered}
    <section id="text-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review your text</h2><p id="review-summary"></p><button type="button" class="usa-button" id="edit-text">Edit text</button><button type="button" class="usa-button" id="send-text">Send text</button></section>
    <p id="review-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return reviewMarkup();
  return rawMarkupFor(variant);
}

/**
 * Records what the review form would send instead of navigating. The consumer
 * owns validation: on submit, each required field with no letter or number
 * gets the shipped error state, with the message linked to the field and
 * marked invalid, and focus moves to the first such field. A fixed field
 * loses the error state on the next submit.
 */
const consumerScript = `
  const form = document.querySelector('#review-form');
  window.submissions = [];
  if (form) {
    const errors = ${JSON.stringify(reviewErrors)};
    const review = document.querySelector('#text-review');
    const summary = document.querySelector('#review-summary');
    const receipt = document.querySelector('#review-receipt');
    const input = document.querySelector('#input-type-text');
    const textarea = document.querySelector('#input-type-textarea');
    const hasText = field => /[\\p{L}\\p{N}]/u.test(field.value);
    const showError = (field, shown) => {
      const id = field.id + '-error';
      document.getElementById(id)?.remove();
      field.closest('.usa-form-group').classList.toggle('usa-form-group--error', shown);
      form.querySelector('label[for="' + field.id + '"]').classList.toggle('usa-label--error', shown);
      field.classList.toggle('usa-input--error', shown);
      if (shown) {
        const message = document.createElement('span');
        message.className = 'usa-error-message';
        message.id = id;
        message.setAttribute('role', 'alert');
        message.textContent = errors[field.id];
        field.before(message);
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', id);
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const invalid = Array.from(form.querySelectorAll('[required]')).filter(
        field => !hasText(field),
      );
      for (const field of form.querySelectorAll('.usa-input, .usa-textarea'))
        showError(field, invalid.includes(field));
      if (invalid.length > 0) {
        invalid[0].focus();
        return;
      }
      summary.textContent =
        'Text input label: ' + input.value + '. Text area label: ' + textarea.value + '.';
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-text').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      input.focus();
    });
    document.querySelector('#send-text').addEventListener('click', () => {
      window.submissions.push(Array.from(new FormData(form).entries()));
      receipt.textContent = 'Text sent. ' + summary.textContent;
      review.hidden = true;
    });
  }
`;

/** The texts of the two alerts the plain HTML probe inserts at once. */
export const probeAlerts = {
  first: "Probe first alert text",
  second: "Probe second alert text",
};

/**
 * A bare page without USWDS assets: one button that appends two elements with
 * the alert role in one click, the first then the second, without moving
 * focus, as the review form's submit inserts the input's and the textarea's
 * error messages. It shows whether the screen reader in this runner announces
 * both of two alerts inserted at once before any USWDS markup is involved.
 */
const probeMarkup = `<button id="probe-alerts-button" type="button">Show two probe alerts</button><div id="probe-alerts-container"></div><script>
  document.querySelector('#probe-alerts-button').addEventListener('click', () => {
    const alerts = ${JSON.stringify([probeAlerts.first, probeAlerts.second])}.map((text) => {
      const alert = document.createElement('div');
      alert.setAttribute('role', 'alert');
      alert.textContent = text;
      return alert;
    });
    document.querySelector('#probe-alerts-container').replaceChildren(...alerts);
  });
</script>`;

export function startFixtureServer() {
  return startServer({
    name: "text-input",
    title: "Text input accessibility test",
    heading: "Text input test",
    plural: "text inputs",
    stickyHeading: "Contact form",
    consumerScript,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
