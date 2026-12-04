import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files. Do not repair their behavior here.
 */
const source = "packages/usa-modal/src";
export const variants = ["default", "large", "forced-action", "nested-form"];

/**
 * Consumer pages built around the unchanged default variant. Each adds content
 * or documented configuration only; USWDS owns opening, focus and hiding.
 */
export const integrations = [
  "multiple-openers",
  "removed-opener",
  "background-state",
  "heading-focus",
  "long-content",
  "sticky-content",
  "delete-request",
  "contact-form",
];

async function parametersFor(variant) {
  const file =
    variant === "large"
      ? "usa-modal~large.json"
      : variant === "forced-action"
        ? "usa-modal~forced-action.json"
        : "usa-modal.json";
  const parameters = JSON.parse(
    await readFile(path.join(source, "content", file), "utf8"),
  );
  // The Storybook nested-forms story passes this flag.
  if (variant === "nested-form") parameters.nestedForms = "true";
  return parameters;
}

async function render(variant, parameters) {
  const file =
    variant === "nested-form"
      ? "test/test-patterns/test-usa-modal--nested-forms.twig"
      : "usa-modal.twig";
  const template = Twig.twig({
    data: await readFile(path.join(source, file), "utf8"),
  });
  return template.render(parameters);
}

export async function rawMarkupFor(variant) {
  if (!variants.includes(variant))
    throw new Error(`Unknown modal variant: ${variant}`);
  return render(variant, await parametersFor(variant));
}

const sections = Array.from(
  { length: 12 },
  (_, index) =>
    `<section><h3>Request section ${index + 1}</h3><p>Check the contact details, requested service and supporting documents for this section. Keep a copy of your submission. You can return to the request and correct its details before you continue.</p></section>`,
).join("");

const contactForm =
  '<form id="contact-form" novalidate><label class="usa-label" for="contact-name">Contact name (required)</label><p class="usa-hint" id="contact-hint">Use the name that should appear on the request.</p><input class="usa-input" id="contact-name" name="contact-name" required aria-describedby="contact-hint" data-focus><div id="contact-feedback"></div><button class="usa-button margin-top-2" type="submit">Save contact</button><p id="contact-status" role="status"></p></form>';

async function markupFor(name) {
  if (!variants.includes(name) && !integrations.includes(name))
    throw new Error(`Unknown modal variant: ${name}`);
  const variant = variants.includes(name) ? name : "default";
  const integration = variant === name ? undefined : name;
  const parameters = await parametersFor(variant);
  const long = ["long-content", "sticky-content"].includes(integration);
  if (long) {
    parameters.header.text = "Review request details";
    parameters.description.text =
      "Review each section before continuing. This consumer example contains extended request instructions.";
  }
  if (integration === "delete-request") {
    parameters.header.text = "Delete saved request?";
    parameters.description.text =
      "Delete saved request 1042? This cannot be undone. Choose Cancel to keep the request.";
    parameters.trigger.text = "Delete saved request 1042";
    parameters.footer[0].text = "Delete request";
    parameters.footer[1].text = "Cancel";
  }
  if (integration === "contact-form") {
    parameters.header.text = "Update request contact";
    parameters.description.text =
      "Enter the required contact name, then save your changes. This consumer example supplies its own validation.";
  }
  // The Twig file points at Storybook's ./img folder. A consumer points it at
  // their own copy of the sprite; this page serves the built one.
  let markup = (await render(variant, parameters)).replaceAll(
    'href="./img/sprite.svg#',
    'href="/assets/img/sprite.svg#',
  );
  const description = `>${parameters.description.text}</p>`;
  if (integration === "contact-form")
    markup = markup.replace(description, `${description}${contactForm}`);
  // data-focus is the documented way to choose the initial focus target.
  if (long || integration === "heading-focus")
    markup = markup.replace(
      `id="${parameters.header.id}"`,
      `id="${parameters.header.id}" tabindex="-1" data-focus`,
    );
  if (long) markup = markup.replace(description, `${description}${sections}`);
  if (integration === "sticky-content")
    markup = markup.replace(
      '<div class="usa-modal__main">',
      '<div class="usa-modal__main"><div id="consumer-sticky-note" style="position: sticky; top: 0; z-index: 1; background: white; color: black; padding: 12px;">Request review in progress</div>',
    );
  if (integration === "delete-request")
    markup = markup
      .replace(
        "data-close-modal>Delete request</button>",
        'data-close-modal id="confirm-delete">Delete request</button>',
      )
      .replace(
        "data-close-modal>Cancel</button>",
        'data-close-modal id="cancel-delete" data-focus>Cancel</button>',
      );
  if (integration === "multiple-openers") {
    // A second opener for the same dialog, copied from the Twig output.
    const opener = markup.match(/<a\b[^>]*data-open-modal[^>]*>[^<]*<\/a>/)[0];
    const second = opener
      .replace("<a ", '<a id="second-opener" ')
      .replace(/>[^<]*<\/a>$/, ">Open the same modal again</a>");
    markup = markup.replace(opener, `${opener}${second}`);
  }
  if (integration === "removed-opener")
    markup = `<p id="consumer-workflow">After dismissing the warning, continue editing the request. The page removes the warning's opener while the dialog is open.</p>${markup}<button id="continue-editing" type="button">Continue editing the request</button>`;
  if (integration === "delete-request")
    markup = `<p id="saved-record">Saved request 1042</p><p id="delete-status" role="status">Request 1042 is saved.</p>${markup}`;
  if (integration === "background-state")
    markup = `${markup}<section id="background-absent" class="background-state"><h2>Background without hidden attribute</h2></section><section id="background-true" class="background-state" aria-hidden="true"><h2>Previously hidden background</h2></section><section id="background-false" class="background-state" aria-hidden="false"><h2>Explicitly exposed background</h2></section>`;
  return markup;
}

/**
 * Runs before USWDS initializes. Consumer behavior only: simulated storage for
 * the delete example and field validation for the contact form.
 */
const consumerScript = `
  // A site layout puts these regions beside <main>, as body children.
  document.querySelector('main').after(...document.querySelectorAll('.background-state'));
  const record = document.querySelector('#saved-record');
  if (record) {
    const key = 'modal-consumer-request-1042';
    if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, 'saved');
    const show = () => {
      const deleted = sessionStorage.getItem(key) === 'deleted';
      if (deleted) document.querySelector('#saved-record')?.remove();
      document.querySelector('#delete-status').textContent = deleted ? 'Request 1042 deleted.' : 'Request 1042 is saved.';
    };
    show();
    document.querySelector('#confirm-delete').addEventListener('click', () => {
      sessionStorage.setItem(key, 'deleted');
      show();
    });
  }
  const form = document.querySelector('#contact-form');
  if (form) {
    window.contactSubmissions = [];
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = document.querySelector('#contact-name');
      const feedback = document.querySelector('#contact-feedback');
      const status = document.querySelector('#contact-status');
      const value = input.value.trim();
      window.contactSubmissions.push({ trusted: event.isTrusted, value });
      feedback.replaceChildren();
      if (!value) {
        const error = document.createElement('p');
        error.id = 'contact-error';
        error.className = 'usa-error-message';
        error.textContent = 'Contact name is required. Enter a contact name.';
        feedback.append(error);
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'contact-hint contact-error');
        status.textContent = '';
      } else {
        input.removeAttribute('aria-invalid');
        input.setAttribute('aria-describedby', 'contact-hint');
        status.textContent = 'Contact saved: ' + value;
      }
    });
  }
`;

/**
 * A plain anchor with button role, the element kind of the modal opener, for
 * the native reader prerequisite. No USWDS CSS or JavaScript.
 */
const prerequisiteMarkup =
  '<a id="probe-link" role="button" href="#probe-target">Open plain anchor</a><span id="probe-target"></span>';

export function startFixtureServer() {
  return startServer({
    name: "modal",
    title: "Modal accessibility test",
    heading: "Modal test",
    plural: "modals",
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
