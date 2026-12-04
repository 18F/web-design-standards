import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-site-alert/src/usa-site-alert.twig";

/**
 * The data of the Twig default and of each shipped story. The stories give
 * each example its own region name by appending commas to "Site alert".
 */
const source = "packages/usa-site-alert/src/content";
const content = {
  default: `${source}/usa-site-alert.json`,
  info: `${source}/usa-site-alert~info.json`,
  emergency: `${source}/usa-site-alert~emergency.json`,
  "emergency-list": `${source}/usa-site-alert~emergency-list.json`,
  "emergency-no-header": `${source}/usa-site-alert~emergency-no-header.json`,
  "emergency-no-icon": `${source}/usa-site-alert~emergency-no-icon.json`,
  "emergency-slim": `${source}/usa-site-alert~emergency-slim.json`,
};
export const variants = Object.keys(content);
export const integrations = [];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown site alert variant: ${variant}`);
  return Twig.twig({ path: template, async: false, rethrow: true }).render(
    JSON.parse(await readFile(content[variant], "utf8")),
  );
}

/**
 * The links have placeholder hrefs, so a consumer records each activation by
 * the link's position among the site alert's links instead of navigating.
 * Labels repeat across stories, so the position identifies the link.
 */
const consumerScript = `
  window.siteAlertClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-site-alert a');
    if (link) window.siteAlertClicks.push([...document.querySelectorAll('.usa-site-alert a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a region named "Reader probe" holding a
 * level 3 heading, a paragraph with one link and a list of three items. It
 * shows how the screen reader in this runner announces an ordinary named
 * region, heading, link and list before any USWDS markup or styling is
 * involved.
 */
const probeItems = ["Probe first item", "Probe second item", "Probe third item"]
  .map((item) => `<li>${item}</li>`)
  .join("");
const probeMarkup = `<section aria-label="Reader probe"><h3>Probe heading</h3><p>Probe text with a <a href="#probe-link">probe link</a>.</p><ul>${probeItems}</ul></section>`;

/**
 * The site alert is page-level: it spans the window above the page content,
 * as the USWDS guidance shows, so it sits directly in <body> instead of the
 * shared shell's padded 40rem <main>. The focusable buttons before and after
 * give Tab a place to start and to land outside the site alert.
 */
const page = ({ markup, bare = false }, searchParams) => {
  if (searchParams.has("theme") || searchParams.has("layout"))
    throw new Error("The site alert fixture has no theme or layout");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Site alert accessibility test</title>${bare ? "" : '<link rel="stylesheet" href="/assets/css/uswds.css">'}<style>body{margin:0}main{padding:1rem}#before-site-alert,#after-site-alert{margin:1rem}</style></head><body><button id="before-site-alert" type="button">Before site alerts</button><div id="site-alert-example">${markup}</div><main id="main-content"><h1>Site alert test</h1><p>Page content follows the site alert.</p><button id="after-site-alert" type="button">After site alerts</button></main>${bare ? "" : `<script src="/assets/js/uswds.min.js"></script><script>${consumerScript}</script>`}</body></html>`;
};

// Same contract as the shared fixture server with a page-level shell.
export function startFixtureServer() {
  return startServer({
    name: "site-alert",
    shell: page,
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/") return { markup: await rawMarkupFor(variant) };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
