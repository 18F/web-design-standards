import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

export const variants = [
  "default",
  "default-value",
  "disabled",
  "aria-disabled",
];

export const configurations = ["limits"];

export const integrations = ["validation", "booking"];

const source = "packages/usa-time-picker/src";

/**
 * The template's HTML string before any DOM parser touches it, so structure
 * tests see errors that parser recovery would hide. Only the Twig arguments
 * the upstream stories pass are set.
 */
export async function rawMarkupFor(variant) {
  if (![...variants, ...configurations, ...integrations].includes(variant))
    throw new Error(`Unknown time picker variant: ${variant}`);
  const template = Twig.twig({
    data: await readFile(`${source}/usa-time-picker.twig`, "utf8"),
  });
  return template.render({
    defaultValue: variant === "default-value" ? "1:00pm" : "",
    disabled_state: ["disabled", "aria-disabled"].includes(variant)
      ? variant
      : "none",
  });
}

/**
 * Consumer configuration and content are applied to the input before
 * enhancement: the documented data-min-time, data-max-time and data-step
 * options, a required state and longer label and hint text. Nothing here
 * repairs what the enhanced widget does with them.
 */
async function markupFor(variant, { long = false } = {}) {
  let markup = await rawMarkupFor(variant);
  if (long || ["limits", "validation"].includes(variant)) {
    const dom = new JSDOM(markup);
    const document = dom.window.document;
    if (variant === "limits")
      Object.assign(document.querySelector(".usa-time-picker").dataset, {
        minTime: "09:00",
        maxTime: "17:00",
        step: "15",
      });
    if (variant === "validation")
      document.querySelector("input").setAttribute("required", "");
    if (long) {
      document.querySelector("label").textContent =
        "Appointment time for your in-person visit to the regional passport office";
      document.querySelector(".usa-hint").textContent =
        "Select a time from the dropdown. Type into the input to filter options, for example 1p for one in the afternoon.";
    }
    markup = document.body.innerHTML;
    dom.window.close();
  }
  // USWDS styles .usa-error-message display: block, which overrides the hidden
  // attribute, so the consumer hides a plain wrapper around the message.
  if (variant === "validation")
    return `<form id="time-form" novalidate>${markup}<div id="appointment-time-error-region" hidden><p id="appointment-time-error" class="usa-error-message">Select an appointment time from the list before continuing.</p></div><button type="submit">Continue</button><p id="time-success" role="status"></p></form>`;
  if (variant === "booking")
    return `<form id="booking-form"><div id="booking-options"><p>Appointments last 30 minutes. Review your time before confirming.</p>${markup}<button type="submit">Review appointment</button></div><section id="booking-review" aria-labelledby="review-heading" hidden><h2 id="review-heading" tabindex="-1">Review appointment</h2><p id="booking-summary"></p><button type="button" id="edit-booking">Change time</button><button type="button" id="confirm-booking">Confirm appointment</button></section><p id="booking-receipt" role="status"></p></form>`;
  return markup;
}

/**
 * USWDS builds the time picker on DOMContentLoaded, so the consumer script
 * waits for it. It manages only consumer-owned error and review state: hint
 * propagation to the generated input stays the component's job.
 */
const consumerScript = `
document.addEventListener("DOMContentLoaded", () => {
const form=document.querySelector('#time-form');
if(form){
 const input=form.querySelector('[role=combobox]'),select=form.querySelector('select'),error=form.querySelector('#appointment-time-error-region');
 const initialDescription=input.getAttribute('aria-describedby');
 const clear=()=>{error.hidden=true;input.removeAttribute('aria-invalid');if(initialDescription===null)input.removeAttribute('aria-describedby');else input.setAttribute('aria-describedby',initialDescription);};
 form.addEventListener('submit',event=>{event.preventDefault();if(select.value){clear();document.querySelector('#time-success').textContent='Time accepted.';}else{error.hidden=false;input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',[initialDescription,'appointment-time-error'].filter(Boolean).join(' '));input.focus();}});
 form.addEventListener('change',()=>{if(select.value)clear();});
}
const booking=document.querySelector('#booking-form');
if(booking){
 const options=document.querySelector('#booking-options'),review=document.querySelector('#booking-review'),summary=document.querySelector('#booking-summary');
 booking.addEventListener('submit',event=>{event.preventDefault();const select=booking.querySelector('select');if(!select.value){booking.querySelector('[role=combobox]').focus();return;}summary.textContent='Appointment at '+select.selectedOptions[0].textContent+'.';options.hidden=true;review.hidden=false;document.querySelector('#review-heading').focus();});
 document.querySelector('#edit-booking').addEventListener('click',()=>{review.hidden=true;options.hidden=false;booking.querySelector('[role=combobox]').focus();});
 document.querySelector('#confirm-booking').addEventListener('click',()=>{document.querySelector('#booking-receipt').textContent='Appointment confirmed. '+summary.textContent;review.hidden=true;});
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
    name: "time-picker",
    title: "Time picker accessibility test",
    heading: "Time picker test",
    plural: "time pickers",
    stickyHeading: "Appointment booking",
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
