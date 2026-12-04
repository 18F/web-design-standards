import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig files. Do not repair their behavior. */
const source = "packages/usa-input-prefix-suffix/src";

/**
 * Upstream stories, one per `usa-input-prefix-suffix.stories.js` export: the
 * template each renders and its disabled state. The stories have no default,
 * so a page without a variant renders the first story, `prefix`.
 */
const stories = {
  prefix: { template: "usa-input-prefix.twig", disabled_state: "none" },
  "prefix-disabled": {
    template: "usa-input-prefix.twig",
    disabled_state: "disabled",
  },
  "prefix-aria-disabled": {
    template: "usa-input-prefix.twig",
    disabled_state: "aria-disabled",
  },
  suffix: { template: "usa-input-suffix.twig", disabled_state: "none" },
  "suffix-disabled": {
    template: "usa-input-suffix.twig",
    disabled_state: "disabled",
  },
  "suffix-aria-disabled": {
    template: "usa-input-suffix.twig",
    disabled_state: "aria-disabled",
  },
};
export const variants = Object.keys(stories);

/** Consumer examples built around the unchanged `prefix` rendering. */
export const integrations = ["checkout"];

/** The error the checkout example shows for a card number it cannot use. */
export const checkoutErrorText =
  "Enter the 15 or 16 digits on the front of your card, with no spaces.";

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown input prefix or suffix variant: ${variant}`);
  const { template, ...state } = stories[variant];
  return Twig.twig({
    data: await readFile(`${source}/${template}`, "utf8"),
  }).render(state);
}

/**
 * A consumer checkout that takes a card number: the prefix story's first
 * group, unchanged, gets a submit button, an error message the consumer shows
 * for a number it cannot use and a review step, so a person can check and
 * correct the number before paying. The story's second group shows the same
 * field in its error state; a checkout asks for the number once, so it is left
 * out. USWDS styles `.usa-error-message` display: block, which overrides the
 * hidden attribute, so the consumer hides a plain wrapper.
 */
async function checkoutMarkup() {
  const dom = new JSDOM(await rawMarkupFor("prefix"));
  const { document } = dom.window;
  const form = document.querySelector("form");
  form.id = "checkout-form";
  form.setAttribute("novalidate", "");
  const errorLabel = document.querySelector(
    'label[for="example-input-prefix-error"]',
  );
  errorLabel.nextElementSibling.remove();
  errorLabel.remove();
  const error = document.createElement("div");
  error.id = "card-number-error-region";
  error.hidden = true;
  const message = document.createElement("span");
  message.className = "usa-error-message";
  message.id = "card-number-error";
  message.textContent = checkoutErrorText;
  error.append(message);
  document.querySelector('label[for="example-input-prefix"]').after(error);
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "usa-button";
  submit.textContent = "Review payment";
  form.append(submit);
  const rendered = form.outerHTML;
  dom.window.close();
  return `${rendered}
    <section id="payment-review" aria-labelledby="payment-review-heading" hidden><h2 id="payment-review-heading" tabindex="-1">Review your payment</h2><p id="payment-summary"></p><button type="button" class="usa-button" id="edit-card-number">Edit card number</button><button type="button" class="usa-button" id="pay">Pay now</button></section>
    <p id="payment-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return checkoutMarkup();
  return rawMarkupFor(variant);
}

/**
 * Records what the checkout would send instead of navigating. The consumer
 * owns the error: it accepts 15 or 16 digits on submit, shows the message,
 * marks the group with the component's own error class, links the message to
 * the field and returns focus there.
 */
const consumerScript = `
  const form = document.querySelector('#checkout-form');
  window.payments = [];
  if (form) {
    const field = document.querySelector('#example-input-prefix');
    const group = field.closest('.usa-input-group');
    const error = document.querySelector('#card-number-error-region');
    const review = document.querySelector('#payment-review');
    const summary = document.querySelector('#payment-summary');
    const receipt = document.querySelector('#payment-receipt');
    const showError = (shown) => {
      error.hidden = !shown;
      group.classList.toggle('usa-input-group--error', shown);
      if (shown) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', 'card-number-error');
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    };
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!/^[0-9]{15,16}$/.test(field.value) || field.validity.patternMismatch) {
        showError(true);
        field.focus();
        return;
      }
      showError(false);
      summary.textContent = 'Card number: ' + field.value;
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#payment-review-heading').focus();
    });
    document.querySelector('#edit-card-number').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      field.focus();
    });
    document.querySelector('#pay').addEventListener('click', () => {
      window.payments.push(field.value);
      receipt.textContent = 'Payment sent with card number ' + field.value;
      review.hidden = true;
    });
  }
`;

/**
 * The prefix template references the credit card icon in the sprite at
 * ./img/, which a site serves beside its pages; /img/ maps to the same built
 * images.
 */
export function startFixtureServer() {
  return startServer({
    name: "input-prefix-suffix",
    title: "Input prefix or suffix accessibility test",
    heading: "Input prefix or suffix test",
    plural: "input groups",
    stickyHeading: "Payment form",
    consumerScript,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "prefix") }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
