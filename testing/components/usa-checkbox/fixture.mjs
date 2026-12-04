import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files. Do not repair their behavior here.
 */
const source = "packages/usa-checkbox/src";
export const variants = [
  "default",
  "tile",
  "disabled",
  "disabled-tile",
  "aria-disabled",
  "aria-disabled-tile",
  "indeterminate",
  "indeterminate-tile",
  "test",
  "multi-column",
];

export const integrations = [
  "hint",
  "validation",
  "transaction",
  "status",
  "pair",
  "repeated",
];

export async function rawMarkupFor(variant) {
  const integration = integrations.includes(variant);
  if (!variants.includes(variant) && !integration)
    throw new Error(`Unknown checkbox variant: ${variant}`);
  const file =
    variant === "test"
      ? "test/test-patterns/test-usa-checkbox.twig"
      : variant === "multi-column"
        ? "test/test-patterns/test-usa-multi-column-checkboxes.twig"
        : variant.includes("tile")
          ? "usa-checkbox--tile.twig"
          : "usa-checkbox.twig";
  const template = Twig.twig({
    data: await readFile(path.join(source, file), "utf8"),
  });
  return template.render({
    disabled_state: variant.startsWith("aria-disabled")
      ? "aria-disabled"
      : variant.startsWith("disabled")
        ? "disabled"
        : "none",
    indeterminate_state: variant.startsWith("indeterminate"),
  });
}

async function markupFor(variant) {
  const markup = await rawMarkupFor(variant);
  if (variant === "multi-column") {
    // The test page wraps its form in its own <main>. Keep the content and
    // drop that wrapper, since the fixture page already has one.
    const dom = new JSDOM(markup);
    const rendered = dom.window.document.querySelector("main").innerHTML;
    dom.window.close();
    return rendered;
  }
  if (!integrations.includes(variant)) return markup;
  // Two shipped examples on one page, each exactly as its Twig file renders.
  if (variant === "pair") return `${markup}${await rawMarkupFor("tile")}`;
  // A documented consumer integration, separate from the unchanged examples.
  const dom = new JSDOM(variant === "repeated" ? `${markup}${markup}` : markup);
  const { document } = dom.window;
  if (variant === "repeated") {
    // The default Twig file has fixed IDs and no ID parameter, so a consumer
    // that renders it twice must give the second copy its own IDs, label
    // targets and name. Each copy also gets a group hint.
    const [first, second] = document.querySelectorAll("fieldset");
    for (const element of second.querySelectorAll("[id]"))
      element.id = `${element.id}-second`;
    for (const label of second.querySelectorAll("label[for]"))
      label.htmlFor = `${label.htmlFor}-second`;
    for (const input of second.querySelectorAll("input"))
      input.name = `${input.name}-second`;
    for (const [fieldset, id] of [
      [first, "historical-hint"],
      [second, "historical-hint-second"],
    ]) {
      const hint = document.createElement("span");
      hint.id = id;
      hint.className = "usa-hint";
      hint.textContent = "Select all that apply.";
      fieldset.querySelector("legend").after(hint);
      fieldset.setAttribute("aria-describedby", id);
    }
    const rendered = document.body.innerHTML;
    dom.window.close();
    return rendered;
  }
  if (variant === "transaction") {
    document.querySelector("legend").textContent =
      "Choose portraits to purchase";
    const instructions = document.createElement("p");
    instructions.textContent =
      "Each portrait costs $10. Review your selection before confirming the purchase.";
    instructions.id = "purchase-instructions";
    document
      .querySelector("fieldset")
      .setAttribute("aria-describedby", instructions.id);
    document.querySelector("legend").after(instructions);
    const rendered = document.body.innerHTML;
    dom.window.close();
    return `<form id="purchase-form"><div id="purchase-options">${rendered}<button type="submit">Review purchase</button></div>
      <section id="purchase-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review purchase</h2><p id="purchase-summary"></p><button type="button" id="edit-purchase">Change selection</button><button type="button" id="confirm-purchase">Confirm purchase</button></section>
      <p id="purchase-receipt" role="status"></p></form>`;
  }
  if (variant === "status") {
    const status = document.createElement("p");
    status.id = "checkbox-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-atomic", "true");
    document.querySelector("fieldset").after(status);
    const rendered = document.body.innerHTML;
    dom.window.close();
    return rendered;
  }
  const input = document.querySelector("#check-historical-douglass");
  input.setAttribute("aria-describedby", "checkbox-hint");
  const hint = document.createElement("p");
  hint.id = "checkbox-hint";
  hint.className = "usa-hint";
  hint.textContent = "Select Frederick Douglass to continue.";
  input.closest("fieldset").append(hint);
  if (variant === "validation") {
    input.required = true;
    // USWDS styles .usa-error-message display: block, which overrides the
    // hidden attribute, so the consumer hides a plain wrapper around it.
    const region = document.createElement("div");
    region.id = "checkbox-error-region";
    region.hidden = true;
    const error = document.createElement("p");
    error.id = "checkbox-error";
    error.className = "usa-error-message";
    error.textContent = "Select Frederick Douglass before continuing.";
    region.append(error);
    input.closest("fieldset").append(region);
  }
  const rendered = document.body.innerHTML;
  dom.window.close();
  return variant === "validation"
    ? `<form id="checkbox-form" novalidate>${rendered}<button type="submit">Continue</button></form>`
    : rendered;
}

const validationScript = `
  const form = document.querySelector('#checkbox-form');
  if (form) {
    const input = document.querySelector('#check-historical-douglass');
    const error = document.querySelector('#checkbox-error-region');
    form.addEventListener('submit', event => {
      event.preventDefault();
      error.hidden = input.checked;
      input.setAttribute('aria-invalid', String(!input.checked));
      input.setAttribute('aria-describedby', input.checked ? 'checkbox-hint' : 'checkbox-hint checkbox-error');
      if (!input.checked) input.focus();
    });
    input.addEventListener('change', () => {
      if (input.checked) {
        error.hidden = true;
        input.removeAttribute('aria-invalid');
        input.setAttribute('aria-describedby', 'checkbox-hint');
      }
    });
  }
  const purchase = document.querySelector('#purchase-form');
  if (purchase) {
    const options = document.querySelector('#purchase-options');
    const review = document.querySelector('#purchase-review');
    const summary = document.querySelector('#purchase-summary');
    const receipt = document.querySelector('#purchase-receipt');
    purchase.addEventListener('submit', event => {
      event.preventDefault();
      const checked = [...purchase.querySelectorAll('input:checked')];
      summary.textContent = checked.length
        ? checked.map(input => input.labels[0].textContent.trim()).join(', ') + '. Total: $' + (checked.length * 10) + '.'
        : 'No portraits selected. Total: $0.';
      options.hidden = true;
      review.hidden = false;
      document.querySelector('#review-heading').focus();
    });
    document.querySelector('#edit-purchase').addEventListener('click', () => {
      review.hidden = true;
      options.hidden = false;
      purchase.querySelector('button[type=submit]').focus();
    });
    document.querySelector('#confirm-purchase').addEventListener('click', () => {
      receipt.textContent = 'Purchase confirmed. ' + summary.textContent;
      review.hidden = true;
    });
  }
  const status = document.querySelector('#checkbox-status');
  if (status) {
    const input = document.querySelector('#check-historical-douglass');
    let version = 0;
    input.addEventListener('change', async () => {
      const current = ++version;
      const response = await fetch('/selection-status?selected=' + input.checked);
      const message = await response.text();
      if (current === version) status.textContent = message;
    });
  }
`;

export function startFixtureServer() {
  return startServer({
    name: "checkbox",
    title: "Checkbox accessibility test",
    heading: "Checkbox test",
    plural: "checkboxes",
    stickyHeading: "Portrait selection",
    themeStylesheet: "testing/components/usa-checkbox/themes.scss",
    exampleClass: (theme) => (theme === "inverse" ? "checkbox-tests" : ""),
    consumerScript: validationScript,
    render: async (pathname, searchParams) =>
      pathname === "/"
        ? { markup: await markupFor(searchParams.get("variant") || "default") }
        : undefined,
    routes: {
      "/selection-status": (searchParams) =>
        searchParams.get("selected") === "true"
          ? "Selection saved: Frederick Douglass selected."
          : "Selection saved: Frederick Douglass removed.",
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
