import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** Render the component's actual Twig file. Do not repair its behavior here. */
const template = "packages/usa-character-count/src/usa-character-count.twig";

/** Documented Twig parameters only. Each variant is a shipped story. */
const parameters = {
  default: { disabled_state: "none" },
  disabled: { disabled_state: "disabled" },
  "aria-disabled": { disabled_state: "aria-disabled" },
};
export const variants = Object.keys(parameters);

/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["review"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown character count variant: ${variant}`);
  return Twig.twig({ data: await readFile(template, "utf8") }).render(
    parameters[variant],
  );
}

/**
 * A consumer message form: the shipped textarea form gets a submit button and a
 * review step, so a person can check and correct the text before sending.
 */
async function reviewMarkup() {
  const dom = new JSDOM(await rawMarkupFor("default"));
  const { document } = dom.window;
  const form = document.querySelector("#with-hint-textarea").closest("form");
  form.id = "message-form";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "usa-button";
  submit.textContent = "Review message";
  form.append(submit);
  const rendered = form.outerHTML;
  dom.window.close();
  return `${rendered}
    <section id="message-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review message</h2><p id="message-summary"></p><button type="button" class="usa-button" id="edit-message">Edit message</button><button type="button" class="usa-button" id="send-message">Send message</button></section>
    <p id="message-receipt" role="status"></p>`;
}

async function markupFor(variant) {
  if (integrations.includes(variant)) return reviewMarkup();
  return rawMarkupFor(variant);
}

/**
 * Records what the review form would send instead of navigating. The browser's
 * own constraint validation still blocks a submission over the limit.
 */
const consumerScript = `
  const form = document.querySelector('#message-form');
  window.submissions = [];
  if (form) {
    const review = document.querySelector('#message-review');
    const summary = document.querySelector('#message-summary');
    const receipt = document.querySelector('#message-receipt');
    const field = document.querySelector('#with-hint-textarea');
    form.addEventListener('submit', event => {
      event.preventDefault();
      summary.textContent = field.value;
      form.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-message').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      field.focus();
    });
    document.querySelector('#send-message').addEventListener('click', () => {
      window.submissions.push(Array.from(new FormData(form).entries()));
      receipt.textContent = 'Message sent: ' + summary.textContent;
      review.hidden = true;
    });
  }
`;

export function startFixtureServer() {
  return startServer({
    name: "character-count",
    title: "Character count accessibility test",
    heading: "Character count test",
    plural: "character counts",
    stickyHeading: "Message form",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "default") }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
