import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig file with each story's own parameter
 * file. Do not repair its behavior here.
 */
const source = "packages/usa-search/src";
const template = "usa-search.twig";
const content = {
  default: "usa-search.json",
  big: "usa-search~big.json",
  small: "usa-search~small.json",
  "lang-es": "usa-search~lang-es.json",
  "big-lang-es": "usa-search~big-lang-es.json",
  "small-lang-es": "usa-search~small-lang-es.json",
};

export const variants = Object.keys(content);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown search variant: ${variant}`);
  return Twig.twig({
    path: path.join(source, template),
    async: false,
    rethrow: true,
  }).render(
    JSON.parse(
      await readFile(path.join(source, "content", content[variant]), "utf8"),
    ),
  );
}

/**
 * A bare page without USWDS assets: a search landmark named by a region, a
 * labelled search field and a submit button. It shows how the screen reader
 * in this runner announces an ordinary search form before any USWDS markup
 * or styling is involved.
 */
const probeMarkup = `<section aria-label="Probe region"><form role="search"><label for="probe-field">Probe field</label><input id="probe-field" type="search" name="search"><button type="submit">Probe submit</button></form></section>`;

/**
 * The form has no action: submitting it would reload the page with the query.
 * The consumer records each submission's fields instead of navigating.
 */
const consumerScript = `
  window.searchSubmissions = [];
  document.addEventListener('submit', event => {
    if (!event.target.matches('.usa-search')) return;
    event.preventDefault();
    window.searchSubmissions.push(Array.from(new FormData(event.target).entries()));
  });`;

/**
 * The Twig references the search icon at ./img/, which a site serves beside
 * its pages; /img/ maps to the same built images.
 */
export function startFixtureServer() {
  return startServer({
    name: "search",
    title: "Search accessibility test",
    heading: "Search test",
    plural: "search forms",
    stickyHeading: "Site header",
    consumerScript,
    assets: { "/img/": "dist/img" },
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
