import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

export const variants = ["default", "disabled", "aria-disabled", "multiple"];

export const configurations = [
  "preset",
  "placeholder",
  "disabled-preset",
  "aria-disabled-preset",
  "required",
  "custom-filter",
  "no-filtering",
  "diacritics",
];

export const integrations = ["hint", "validation", "transaction"];

const source = "packages/usa-combo-box/src";

/**
 * The template's HTML string before any DOM parser touches it, so structure
 * tests see errors that parser recovery would hide. `multiple` is the upstream
 * test pattern with four combo boxes on one page.
 */
export async function rawMarkupFor(variant, { long = false } = {}) {
  if (![...variants, ...configurations, ...integrations].includes(variant))
    throw new Error(`Unknown combo box variant: ${variant}`);
  if (variant === "multiple")
    return Twig.twig({
      path: path.resolve(source, "test/test-patterns/test-usa-combo-box.twig"),
      namespaces: { components: path.resolve("packages") },
      async: false,
    }).render({});
  const content = JSON.parse(
    await readFile(`${source}/usa-combo-box.json`, "utf8"),
  );
  const template = Twig.twig({
    data: await readFile(`${source}/usa-combo-box.twig`, "utf8"),
  });
  return template.render({
    ...content,
    disabled_state: variant.startsWith("aria-disabled")
      ? "aria-disabled"
      : variant.startsWith("disabled")
        ? "disabled"
        : "none",
    default_value: variant.includes("preset") ? "blackberry" : "",
    placeholder: variant === "placeholder" ? "Search fruits" : "",
    required: ["required", "validation"].includes(variant),
    ...(long
      ? {
          label:
            "Select the fruit you would like included in your next delivery of seasonal produce",
        }
      : {}),
  });
}

/**
 * Consumer configuration and content are applied to the select before
 * enhancement. Nothing here repairs what the enhanced widget does with them.
 */
async function markupFor(variant, { long = false } = {}) {
  let markup = await rawMarkupFor(variant, { long });
  if (variant === "multiple") return markup;
  if (
    long ||
    [
      "hint",
      "validation",
      "custom-filter",
      "no-filtering",
      "diacritics",
    ].includes(variant)
  ) {
    const dom = new JSDOM(markup);
    const document = dom.window.document;
    const combo = document.querySelector(".usa-combo-box");
    if (variant === "custom-filter")
      combo.setAttribute("data-filter", "{{query}}.*");
    if (variant === "no-filtering")
      combo.setAttribute("data-disable-filtering", "true");
    if (variant === "diacritics") {
      const option = document.querySelector('option[value="apple"]');
      option.textContent = "Açaí";
      option.value = "acai";
    }
    if (long)
      document.querySelector('option[value="blackberry"]').textContent =
        "Blackberry grown locally and delivered in reusable packaging with your next seasonal produce order";
    if (variant === "hint" || variant === "validation") {
      const hint = document.createElement("p");
      hint.id = "combo-hint";
      hint.className = "usa-hint";
      hint.textContent = "Choose one fruit from the available options.";
      document.querySelector("label").after(hint);
      document
        .querySelector("select")
        .setAttribute("aria-describedby", hint.id);
    }
    markup = document.body.innerHTML;
    dom.window.close();
  }
  // USWDS styles .usa-error-message display: block, which overrides the hidden
  // attribute, so the consumer hides a plain wrapper around the message.
  if (variant === "validation")
    return `<form id="combo-form" novalidate>${markup}<div id="combo-error-region" hidden><p id="combo-error" class="usa-error-message">Select a fruit from the list before continuing.</p></div><button type="submit">Continue</button><p id="combo-success" role="status"></p></form>`;
  if (variant === "transaction")
    return `<form id="purchase-form"><div id="purchase-options"><p>A fruit delivery costs $10. Review your selection before confirming.</p>${markup}<button type="submit">Review purchase</button></div><section id="purchase-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review purchase</h2><p id="purchase-summary"></p><button type="button" id="edit-purchase">Change selection</button><button type="button" id="confirm-purchase">Confirm purchase</button></section><p id="purchase-receipt" role="status"></p></form>`;
  return markup;
}

/**
 * USWDS builds the combo box input on DOMContentLoaded, so the consumer script
 * waits for it. It manages only consumer-owned error state: hint propagation
 * to the generated input stays the component's job.
 */
const consumerScript = `
document.addEventListener("DOMContentLoaded", () => {
const form=document.querySelector('#combo-form');
if(form){
 const input=form.querySelector('[role=combobox]'),select=form.querySelector('select'),error=form.querySelector('#combo-error-region');
 const initialDescription=input.getAttribute('aria-describedby');
 const clear=()=>{error.hidden=true;input.removeAttribute('aria-invalid');if(initialDescription===null)input.removeAttribute('aria-describedby');else input.setAttribute('aria-describedby',initialDescription);};
 form.addEventListener('submit',event=>{event.preventDefault();if(select.value){clear();document.querySelector('#combo-success').textContent='Selection accepted.';}else{error.hidden=false;input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',[initialDescription,'combo-error'].filter(Boolean).join(' '));input.focus();}});
 form.addEventListener('change',()=>{if(select.value)clear();});
}
const purchase=document.querySelector('#purchase-form');
if(purchase){
 const options=document.querySelector('#purchase-options'),review=document.querySelector('#purchase-review'),summary=document.querySelector('#purchase-summary');
 purchase.addEventListener('submit',event=>{event.preventDefault();const select=purchase.querySelector('select');if(!select.value){purchase.querySelector('[role=combobox]').focus();return;}summary.textContent=select.selectedOptions[0].textContent+'. Total: $10.';options.hidden=true;review.hidden=false;document.querySelector('#review-heading').focus();});
 document.querySelector('#edit-purchase').addEventListener('click',()=>{review.hidden=true;options.hidden=false;purchase.querySelector('[role=combobox]').focus();});
 document.querySelector('#confirm-purchase').addEventListener('click',()=>{document.querySelector('#purchase-receipt').textContent='Purchase confirmed. '+summary.textContent;review.hidden=true;});
}
}, {once:true});
`;

/**
 * The native prerequisite page is a bare text input and a plain anchor with a
 * button role, without USWDS assets. It proves the reader can type into and
 * Tab through ordinary controls before component tests.
 */
const prerequisiteMarkup =
  '<label for="probe">Keyboard prerequisite</label><input id="probe" type="text"><a id="probe-link" role="button" href="#probe-target">Open plain anchor</a><span id="probe-target"></span>';

export function startFixtureServer() {
  return startServer({
    name: "combo-box",
    title: "Combo box accessibility test",
    heading: "Combo box test",
    plural: "combo boxes",
    stickyHeading: "Fruit selection",
    consumerScript,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default", {
            long: searchParams.get("long") === "1",
          }),
        };
      if (pathname === "/native-prerequisite")
        return { markup: prerequisiteMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
