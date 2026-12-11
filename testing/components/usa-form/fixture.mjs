import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the actual Twig files of each shipped story with that story's own
 * parameter file or args. Do not repair their markup or behavior here.
 */
const templates = "packages/templates";
const signIn = `${templates}/usa-sign-in`;
const collection = "packages/usa-form/src/test/test-pattern/test-usa-form.twig";

/**
 * Upstream stories, one per `usa-form.stories.js` export: the template, the
 * story's parameter file or args, and the wrapper its decorator adds. The
 * stories have no default, so a page without a variant renders the first
 * story, `mailing-address`.
 */
const stories = {
  "mailing-address": { template: `${templates}/usa-address-form.twig` },
  name: { template: `${templates}/usa-name-form.twig` },
  "reset-password": { template: `${templates}/usa-password-reset-form.twig` },
  "sign-in": {
    template: `${signIn}/usa-sign-in-form/usa-sign-in-form.twig`,
    content: `${signIn}/usa-sign-in.json`,
  },
  "sign-in-spanish": {
    template: `${signIn}/usa-sign-in-form/usa-sign-in-form.twig`,
    content: `${signIn}/usa-sign-in~lang-es.json`,
  },
  "sign-in-multiple": {
    template: `${signIn}/includes/_usa-sign-in-multiple-inner.twig`,
    content: `${signIn}/usa-sign-in--multiple/usa-sign-in--multiple.json`,
  },
  "sign-in-multiple-spanish": {
    template: `${signIn}/includes/_usa-sign-in-multiple-inner.twig`,
    content: `${signIn}/usa-sign-in--multiple/usa-sign-in--multiple~lang-es.json`,
  },
  disabled: { template: collection, args: { disabled_state: "disabled" } },
  error: {
    template: collection,
    args: { error_state: true },
    wrapper: "padding-x-205",
  },
};
export const variants = Object.keys(stories);

/** Consumer examples built around the unchanged mailing address story. */
export const integrations = ["validation", "review"];

/** The multiple sign-in stories render their own <main>. */
const pageLevel = (variant) => variant.startsWith("sign-in-multiple");

const storyFor = (variant) => {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown form variant: ${variant}`);
  return stories[variant];
};

/** The story's data: its parameter file merged with its args. */
async function dataFor(variant) {
  const { content, args = {} } = storyFor(variant);
  return {
    ...(content ? JSON.parse(await readFile(content, "utf8")) : {}),
    ...args,
  };
}

/** The language the story's data declares, English when it declares none. */
const languageOf = async (variant) => (await dataFor(variant)).lang ?? "en";

export async function rawMarkupFor(variant) {
  const { template, wrapper } = storyFor(variant);
  const rendered = Twig.twig({
    path: path.resolve(template),
    namespaces: { components: "packages/", templates: `${templates}/` },
    async: false,
    rethrow: true,
  }).render(await dataFor(variant));
  return wrapper ? `<div class="${wrapper}">${rendered}</div>` : rendered;
}

/** The errors the consumer validation shows, keyed by field id. */
export const validationErrors = {
  city: "Enter the city of your mailing address.",
  state: "Select the state, territory or military post of your address.",
  zip: "Enter a ZIP code with 5 digits, or 5 digits, a hyphen and 4 digits, like 20500 or 20500-0003.",
};

/**
 * A consumer address form built around the unchanged mailing address story.
 * The site validates on submit, so the form gets `novalidate`, a Continue
 * button and an error message after each checked field's label, in a plain
 * wrapper the site hides: USWDS styles `.usa-error-message` display: block,
 * which overrides the hidden attribute. With `review`, a valid address goes to
 * a review step where a person can edit it or save it.
 */
async function addressMarkup({ review }) {
  const dom = new JSDOM(await rawMarkupFor("mailing-address"));
  const { document } = dom.window;
  const form = document.querySelector("form");
  form.id = "address-form";
  form.setAttribute("novalidate", "");
  for (const [id, text] of Object.entries(validationErrors)) {
    const wrapper = document.createElement("div");
    wrapper.id = `${id}-error-region`;
    wrapper.hidden = true;
    const message = document.createElement("span");
    message.className = "usa-error-message";
    message.id = `${id}-error`;
    message.textContent = text;
    wrapper.append(message);
    document.querySelector(`label[for="${id}"]`).after(wrapper);
  }
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "usa-button";
  submit.textContent = "Continue";
  form.append(submit);
  const rendered = form.outerHTML;
  dom.window.close();
  const reviewStep = review
    ? '<section id="address-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review your mailing address</h2><p id="address-summary"></p><button type="button" class="usa-button" id="edit-address">Edit address</button><button type="button" class="usa-button" id="save-address">Save address</button></section>'
    : "";
  return `${rendered}${reviewStep}<p id="address-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant))
    return addressMarkup({ review: variant === "review" });
  return rawMarkupFor(variant);
}

/**
 * The site's validation: on submit it checks that City and State are filled
 * and that a typed ZIP code matches the field's own pattern, shows each
 * failing field's message, links it to the field, marks the field invalid and
 * moves focus to the first one. A valid address is recorded, or with a review
 * step shown for review first. Nothing is sent anywhere.
 */
const consumerScript = `
  const form = document.querySelector('#address-form');
  window.submissions = [];
  if (form) {
    const review = document.querySelector('#address-review');
    const summary = document.querySelector('#address-summary');
    const receipt = document.querySelector('#address-receipt');
    const value = id => document.getElementById(id).value.trim();
    const checks = {
      city: () => value('city') !== '',
      state: () => value('state') !== '',
      zip: () => !document.getElementById('zip').validity.patternMismatch,
    };
    const showError = (id, shown) => {
      const field = document.getElementById(id);
      document.getElementById(id + '-error-region').hidden = !shown;
      field.classList.toggle('usa-input--error', shown);
      if (shown) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', id + '-error');
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    };
    const record = () => {
      window.submissions.push(Array.from(new FormData(form).entries()));
      receipt.textContent = 'Address saved: ' + value('mailing-address-1') + ', ' + value('city') + ', ' + value('state') + '.';
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const invalid = Object.keys(checks).filter(id => !checks[id]());
      Object.keys(checks).forEach(id => showError(id, invalid.includes(id)));
      if (invalid.length > 0) {
        document.getElementById(invalid[0]).focus();
        return;
      }
      if (!review) {
        record();
        return;
      }
      summary.textContent = [value('mailing-address-1'), value('mailing-address-2'), value('city'), value('state'), value('zip')].filter(Boolean).join(', ') + '.';
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    if (review) {
      document.querySelector('#edit-address').addEventListener('click', () => {
        review.hidden = true;
        form.hidden = false;
        document.getElementById('mailing-address-1').focus();
      });
      document.querySelector('#save-address').addEventListener('click', () => {
        record();
        review.hidden = true;
      });
    }
  }
`;

/**
 * The plain-HTML probe for the screen reader prerequisites, with no USWDS CSS
 * or script: a required field; a password field and a button whose inline
 * handler shows the password; a field marked invalid and described by its
 * error, which precedes it; a button whose inline handler fills an empty
 * status message, keeping focus; and a submit button whose form's inline
 * submit handler cancels the submission and fills another, as the consumer
 * validation example does.
 */
const prerequisiteMarkup = `<form><fieldset><legend>Probe account</legend><label for="probe-email">Probe email</label><input id="probe-email" type="email" required><label for="probe-password">Probe secret</label><input id="probe-password" type="password"><button id="probe-toggle" type="button" onclick="document.getElementById('probe-password').type = 'text'">Probe reveal</button><label for="probe-town">Probe town</label><span id="probe-town-error">Enter the probe town.</span><input id="probe-town" type="text" aria-invalid="true" aria-describedby="probe-town-error"><button id="probe-save" type="button" onclick="document.getElementById('probe-status').textContent = 'Probe saved: Riverton.'">Probe save</button></fieldset></form><p id="probe-status" role="status"></p><form onsubmit="event.preventDefault(); document.getElementById('probe-receipt').textContent = 'Probe sent: Riverton.'"><button id="probe-send" type="submit">Probe send</button></form><p id="probe-receipt" role="status"></p>`;

/**
 * The single form stories, the consumer examples and the probe sit in the
 * shared shell. Its sentinels read "Before forms" and "After forms". A story
 * whose data declares a language is shown on a page in that language, as on
 * a site in that language: the Spanish stories' data sets `lang` to `es`.
 */
const storyShell = sharedShell({
  name: "form",
  title: "Form accessibility test",
  heading: "Form test",
  plural: "forms",
  stickyHeading: "Address change",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript,
});

/**
 * The multiple sign-in stories render their own <main>, so the example sits
 * directly in <body>, between the same sentinels, on a page in the story's
 * language. The page has no theme or layout.
 */
function multiplePage(markup, lang, searchParams) {
  if (searchParams.has("theme") || searchParams.has("layout"))
    throw new Error("The multiple sign-in pages have no theme or layout");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Form accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"><style>body{margin:0}#before-form,#after-form{margin:1rem}</style></head><body><button id="before-form" type="button">Before forms</button><div id="form-example">${markup}</div><button id="after-form" type="button">After forms</button><script src="/assets/js/uswds.min.js"></script></body></html>`;
}

const page = ({ markup, bare, lang, multiple }, searchParams) =>
  multiple
    ? multiplePage(markup, lang, searchParams)
    : storyShell({ markup, bare }, searchParams).replace(
        '<html lang="en">',
        `<html lang="${lang}">`,
      );

/**
 * The sign-in templates reference images at ./img/, which a site serves
 * beside its pages; /img/ maps to the same built images.
 */
export function startFixtureServer() {
  return startServer({
    name: "form",
    shell: page,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname === "/native-prerequisite")
        return { markup: prerequisiteMarkup, bare: true, lang: "en" };
      if (pathname !== "/") return undefined;
      const variant = searchParams.get("variant") || "mailing-address";
      const story = integrations.includes(variant)
        ? "mailing-address"
        : variant;
      return {
        markup: await markupFor(variant),
        lang: await languageOf(story),
        multiple: pageLevel(story),
      };
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
