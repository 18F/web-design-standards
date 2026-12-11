import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-step-indicator/src/usa-step-indicator.twig";

/**
 * The data of the Twig default and of each shipped story. The default story
 * uses the Twig default's data, so `default` covers both.
 */
const contentDirectory = "packages/usa-step-indicator/src/content";
const content = {
  default: `${contentDirectory}/usa-step-indicator.json`,
  "center-counters-sm": `${contentDirectory}/usa-step-indicator~center-counters-sm.json`,
  "center-counters": `${contentDirectory}/usa-step-indicator~center-counters.json`,
  "center-no-labels": `${contentDirectory}/usa-step-indicator~center-no-labels.json`,
  center: `${contentDirectory}/usa-step-indicator~center.json`,
  "counters-sm": `${contentDirectory}/usa-step-indicator~counters-sm.json`,
  counters: `${contentDirectory}/usa-step-indicator~counters.json`,
  "no-labels": `${contentDirectory}/usa-step-indicator~no-labels.json`,
  short: `${contentDirectory}/usa-step-indicator~short.json`,
};
export const variants = Object.keys(content);
export const integrations = ["multi-step-form"];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown step indicator variant: ${variant}`);
  return Twig.twig({ path: template, async: false, rethrow: true }).render(
    JSON.parse(await readFile(content[variant], "utf8")),
  );
}

/**
 * The `multi-step-form` integration is a consumer example: the default story
 * above a Continue button and the page's own status region, as a form that
 * moves between steps without a page load. USWDS ships no script for the
 * step indicator and gives no guidance for this, so the consumer updates the
 * markup to what the template renders for the next step (the classes,
 * aria-current, the visually hidden status text and the heading counter),
 * names the new step in the heading and writes "Step N of M: <label>" to the
 * status region. Focus stays on Continue.
 */
const formMarkup = (indicator) =>
  `<form id="step-form" action="#">${indicator}<p id="step-status" role="status" aria-atomic="true"></p><button id="step-continue" class="usa-button" type="button">Continue</button></form>`;

const consumerScript = `
  document.addEventListener('click', event => {
    if (!event.target.closest('#step-continue')) return;
    const indicator = document.querySelector('#step-form .usa-step-indicator');
    const segments = [...indicator.querySelectorAll('.usa-step-indicator__segment')];
    const current = indicator.querySelector('.usa-step-indicator__segment--current');
    const index = segments.indexOf(current);
    const next = segments[index + 1];
    if (!next) return;
    current.classList.replace('usa-step-indicator__segment--current', 'usa-step-indicator__segment--complete');
    current.removeAttribute('aria-current');
    current.querySelector('.usa-step-indicator__segment-label').insertAdjacentHTML('beforeend', '<span class="usa-sr-only">completed</span>');
    next.classList.add('usa-step-indicator__segment--current');
    next.setAttribute('aria-current', 'true');
    const nextLabel = next.querySelector('.usa-step-indicator__segment-label');
    nextLabel.querySelector('.usa-sr-only').remove();
    const label = nextLabel.textContent.trim();
    indicator.querySelector('.usa-step-indicator__current-step').textContent = String(index + 2);
    indicator.querySelector('.usa-step-indicator__heading-text').textContent = label;
    document.getElementById('step-status').textContent = 'Step ' + (index + 2) + ' of ' + segments.length + ': ' + label;
  });`;

/**
 * A bare page without USWDS assets: an ordered list of three plain steps,
 * the first ending in the text "completed", the second marked with
 * aria-current="true" and the third ending in "not completed", followed by a
 * level-4 heading. It shows how the screen reader in this runner announces
 * an ordered list, a current item and a heading before any USWDS markup or
 * styling is involved.
 */
const probeMarkup = `<ol><li>Probe first step completed</li><li aria-current="true">Probe current step</li><li>Probe last step not completed</li></ol><h4>Step 2 of 3 Probe heading</h4>`;

export function startFixtureServer() {
  return startServer({
    name: "step-indicator",
    title: "Step indicator accessibility test",
    heading: "Step indicator test",
    plural: "step indicators",
    consumerScript,
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/")
        return variant === "multi-step-form"
          ? { markup: formMarkup(await rawMarkupFor("default")) }
          : { markup: await rawMarkupFor(variant) };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
