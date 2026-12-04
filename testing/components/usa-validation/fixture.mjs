import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files, one per upstream story. Do not
 * repair their markup or behavior here.
 */
const templates = {
  default: "packages/usa-validation/src/usa-validation.twig",
  textarea: "packages/usa-validation/src/usa-validation--textarea.twig",
};
export const variants = Object.keys(templates);

/** Consumer examples built around the unchanged default rendering. */
export const integrations = ["review", "hint"];

/** The hint the consumer hint example adds to the code field. */
export const codeHint = {
  id: "code-hint",
  text: "Find the code on the letter we sent you.",
};

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(templates, variant))
    throw new Error(`Unknown validation variant: ${variant}`);
  return Twig.twig({ data: await readFile(templates[variant], "utf8") }).render(
    {},
  );
}

/**
 * A consumer code form: the shipped form keeps its own submit button, and a
 * review step lets a person check and correct the code before the binding
 * send.
 */
async function reviewMarkup() {
  const dom = new JSDOM(await rawMarkupFor("default"));
  const { document } = dom.window;
  document.querySelector("form").id = "code-form";
  const rendered = document.body.innerHTML;
  dom.window.close();
  return `${rendered}
    <section id="code-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review code</h2><p id="code-summary"></p><button type="button" class="usa-button" id="edit-code">Edit code</button><button type="button" class="usa-button" id="send-code">Send code</button></section>
    <p id="code-receipt" role="status"></p>`;
}

/**
 * A consumer code form that adds a hint below the label and ties it to the
 * field with aria-describedby before the page script runs.
 */
async function hintMarkup() {
  const dom = new JSDOM(await rawMarkupFor("default"));
  const { document } = dom.window;
  const hint = document.createElement("div");
  hint.className = "usa-hint";
  hint.id = codeHint.id;
  hint.textContent = codeHint.text;
  document.querySelector('label[for="code"]').after(hint);
  document.querySelector("#code").setAttribute("aria-describedby", codeHint.id);
  const rendered = document.body.innerHTML;
  dom.window.close();
  return rendered;
}

async function markupFor(variant) {
  if (variant === "review") return reviewMarkup();
  if (variant === "hint") return hintMarkup();
  return rawMarkupFor(variant);
}

/**
 * The shipped forms have no action: submitting one would reload the page with
 * the value in the query. The consumer records each submission's fields
 * instead of navigating. The review example shows its review step on submit
 * and records only what Send code sends.
 */
const consumerScript = `
  window.submissions = [];
  const reviewForm = document.querySelector('#code-form');
  document.addEventListener('submit', event => {
    if (!event.target.matches('.usa-form') || event.target === reviewForm) return;
    event.preventDefault();
    window.submissions.push(Array.from(new FormData(event.target).entries()));
  });
  if (reviewForm) {
    const review = document.querySelector('#code-review');
    const summary = document.querySelector('#code-summary');
    const receipt = document.querySelector('#code-receipt');
    const field = document.querySelector('#code');
    reviewForm.addEventListener('submit', event => {
      event.preventDefault();
      summary.textContent = 'Code: ' + field.value;
      reviewForm.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-code').addEventListener('click', () => {
      review.hidden = true;
      reviewForm.hidden = false;
      field.focus();
    });
    document.querySelector('#send-code').addEventListener('click', () => {
      window.submissions.push(Array.from(new FormData(reviewForm).entries()));
      receipt.textContent = 'Code sent. ' + summary.textContent;
      review.hidden = true;
    });
  }
`;

export function startFixtureServer() {
  return startServer({
    name: "validation",
    title: "Validation accessibility test",
    heading: "Validation test",
    plural: "validation examples",
    stickyHeading: "Code form",
    consumerScript,
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "default") }
        : undefined,
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
