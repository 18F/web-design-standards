import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

export const variants = [
  "default",
  "tile",
  "disabled",
  "disabled-tile",
  "aria-disabled",
  "aria-disabled-tile",
  "unselected",
  "unselected-tile",
];

export const integrations = [
  "hint",
  "validation",
  "status",
  "transaction",
  "pair",
];

export async function rawMarkupFor(variant) {
  if (!variants.includes(variant) && !integrations.includes(variant))
    throw new Error(`Unknown radio variant: ${variant}`);
  // Two groups on one page: the standard and tile templates, which ship with
  // distinct IDs and names.
  if (variant === "pair")
    return `${await rawMarkupFor("default")}${await rawMarkupFor("tile")}`;
  const template = Twig.twig({
    data: await readFile(
      `packages/usa-radio/src/usa-radio${variant.includes("tile") ? "--tile" : ""}.twig`,
      "utf8",
    ),
  });
  // Upstream calls the unselected radio example "indeterminate". It sets no
  // mixed state: the Twig parameter simply removes the initial checked value.
  return template.render({
    disabled_state: variant.startsWith("aria-disabled")
      ? "aria-disabled"
      : variant.startsWith("disabled")
        ? "disabled"
        : "none",
    indeterminate_state:
      variant.startsWith("unselected") || variant === "validation",
  });
}

export async function markupFor(variant) {
  const markup = await rawMarkupFor(variant);
  if (!integrations.includes(variant)) return markup;
  // These additions are explicit consumer-owned integrations. Shipped variants
  // above return the upstream rendering without behavior or markup repairs.
  const dom = new JSDOM(markup);
  const document = dom.window.document;
  if (variant === "hint" || variant === "validation") {
    const hint = document.createElement("p");
    hint.id = "radio-hint";
    hint.className = "usa-hint";
    hint.textContent =
      variant === "validation"
        ? "Choose one historical figure before continuing."
        : "Choose the historical figure whose portrait you want.";
    document.querySelector("legend").after(hint);
    for (const input of document.querySelectorAll("input")) {
      input.setAttribute("aria-describedby", hint.id);
      if (variant === "validation") input.required = true;
    }
  }
  if (variant === "pair") {
    const hints = [
      "Choose the historical figure whose portrait you want.",
      "Choose the historical figure whose biography you want.",
    ];
    for (const [index, fieldset] of [
      ...document.querySelectorAll("fieldset"),
    ].entries()) {
      const hint = document.createElement("p");
      hint.id = index ? `radio-hint-${index + 1}` : "radio-hint";
      hint.className = "usa-hint";
      hint.textContent = hints[index];
      fieldset.querySelector("legend").after(hint);
      for (const input of fieldset.querySelectorAll("input"))
        input.setAttribute("aria-describedby", hint.id);
    }
  }
  const rendered = document.body.innerHTML;
  dom.window.close();
  // USWDS styles .usa-error-message display: block, which overrides the hidden
  // attribute, so the consumer hides a plain wrapper around the message.
  if (variant === "validation")
    return `<form id="radio-form" novalidate>${rendered}<div id="radio-error-region" hidden><p id="radio-error" class="usa-error-message">Select one historical figure before continuing.</p></div><button type="submit">Continue</button><p id="radio-success" role="status"></p></form>`;
  if (variant === "status")
    return `${rendered}<p id="radio-status" role="status" aria-atomic="true"></p>`;
  if (variant === "transaction")
    return `<form id="purchase-form"><div id="purchase-options"><p>A portrait costs $10. Review your selection before confirming the purchase.</p>${rendered}<button type="submit">Review purchase</button></div><section id="purchase-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review purchase</h2><p id="purchase-summary"></p><button type="button" id="edit-purchase">Change selection</button><button type="button" id="confirm-purchase">Confirm purchase</button></section><p id="purchase-receipt" role="status"></p></form>`;
  return rendered;
}

const consumerScript = `
const form=document.querySelector('#radio-form');
if(form){
 const inputs=[...form.querySelectorAll('input')];
 const error=document.querySelector('#radio-error-region');
 const clear=()=>{error.hidden=true;for(const input of inputs){input.removeAttribute('aria-invalid');input.setAttribute('aria-describedby','radio-hint');}};
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(inputs.some(input=>input.checked)){clear();document.querySelector('#radio-success').textContent='Selection accepted.';}
  else{error.hidden=false;for(const input of inputs){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','radio-hint radio-error');}inputs.find(input=>!input.disabled).focus();}
 });
 form.addEventListener('change',clear);
}
const status=document.querySelector('#radio-status');
if(status){let version=0;document.querySelector('fieldset').addEventListener('change',async event=>{const current=++version;const result=await fetch('/selection-status?value='+encodeURIComponent(event.target.value));const text=await result.text();if(current===version)status.textContent=text;});}
const purchase=document.querySelector('#purchase-form');
if(purchase){
 const options=document.querySelector('#purchase-options'),review=document.querySelector('#purchase-review'),summary=document.querySelector('#purchase-summary');
 purchase.addEventListener('submit',event=>{event.preventDefault();const selected=purchase.querySelector('input:checked');summary.textContent=selected.labels[0].textContent.trim()+'. Total: $10.';options.hidden=true;review.hidden=false;document.querySelector('#review-heading').focus();});
 document.querySelector('#edit-purchase').addEventListener('click',()=>{review.hidden=true;options.hidden=false;purchase.querySelector('button[type=submit]').focus();});
 document.querySelector('#confirm-purchase').addEventListener('click',()=>{document.querySelector('#purchase-receipt').textContent='Purchase confirmed. '+summary.textContent;review.hidden=true;});
}
`;

const names = {
  "sojourner-truth": "Sojourner Truth",
  "frederick-douglass": "Frederick Douglass",
  "booker-t-washington": "Booker T. Washington",
};

// The native prerequisite page is bare HTML radios without USWDS assets. It
// proves the reader can operate an ordinary radio group before component tests.
const prerequisiteMarkup = (unselected) =>
  `<fieldset><legend>Reader keyboard prerequisite</legend><input type="radio" name="probe" id="probe-first"${unselected ? "" : " checked"}><label for="probe-first">First probe</label><input type="radio" name="probe" id="probe-second"><label for="probe-second">Second probe</label></fieldset>`;

export function startFixtureServer() {
  return startServer({
    name: "radio",
    title: "Radio accessibility test",
    heading: "Radio test",
    plural: "radios",
    stickyHeading: "Portrait selection",
    themeStylesheet: "testing/components/usa-radio/themes.scss",
    consumerScript,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return {
          markup: prerequisiteMarkup(searchParams.get("unselected") === "1"),
          bare: true,
        };
      return undefined;
    },
    routes: {
      "/selection-status": (searchParams) => {
        const name = names[searchParams.get("value")];
        if (!name) throw new Error("Unknown selection");
        return `Selection saved: ${name}.`;
      },
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
