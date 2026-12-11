import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-summary-box/src/usa-summary-box.twig";

/**
 * The one shipped story renders the Twig with no data, so every link's
 * `placeholder_link` href renders empty and points at the page itself.
 */
const stories = { default: {} };

/**
 * The default story with `placeholder_link` set to a page the browser has not
 * visited, so its links show the unvisited link color.
 */
const options = {
  linked: { args: { placeholder_link: "/winter-storm-guide" } },
};
const parameters = { ...stories, ...options };

export const variants = Object.keys(stories);
export const configurations = Object.keys(options);
export const integrations = [];

/** The markup of a variant or configuration as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(parameters, variant))
    throw new Error(`Unknown summary box variant: ${variant}`);
  return Twig.twig({
    data: await readFile(template, "utf8"),
    rethrow: true,
  }).render(parameters[variant].args ?? {});
}

/**
 * Following a link would leave or reload the fixture. A consumer records each
 * activation by the link's position among the summary box's links and stays
 * on the page.
 */
const consumerScript = `
  window.summaryBoxClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-summary-box__link');
    if (!link) return;
    event.preventDefault();
    window.summaryBoxClicks.push([...document.querySelectorAll('.usa-summary-box__link')].indexOf(link));
  });`;

/**
 * A bare page without USWDS assets: a region named by its level 3 heading
 * through aria-labelledby, holding a list of four items whose sentences
 * contain links. It shows how the screen reader in this runner announces an
 * ordinary named region, heading, list and link before any USWDS markup or
 * styling is involved.
 */
const probeItem = (label) =>
  `<li>Probe sentence with a <a href="#probe">${label}</a> inside.</li>`;
const probeMarkup = `<div role="region" aria-labelledby="probe-heading"><h3 id="probe-heading">Reader probe</h3><ul>${["Probe first link", "Probe second link", "Probe third link", "Probe last link"].map(probeItem).join("")}</ul></div>`;

/**
 * The stories and the probe sit in the shared shell. Its sentinels read
 * "Before summary boxes" and "After summary boxes".
 */
export function startFixtureServer() {
  return startServer({
    name: "summary-box",
    title: "Summary box accessibility test",
    heading: "Summary box test",
    plural: "summary boxes",
    stickyHeading: "Site header",
    consumerScript,
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await rawMarkupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
