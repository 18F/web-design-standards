import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-sidenav/src/usa-sidenav.twig";

/**
 * The data of the Twig default and of each shipped story. The stories give
 * each example its own landmark name by appending commas to "Side
 * navigation".
 */
const content = {
  default: "packages/usa-sidenav/src/usa-sidenav.json",
  "one-level": "packages/usa-sidenav/src/usa-sidenav~one-level.json",
  "two-levels": "packages/usa-sidenav/src/usa-sidenav~two-levels.json",
  "three-levels": "packages/usa-sidenav/src/usa-sidenav~three-levels.json",
};
export const variants = Object.keys(content);
export const integrations = ["grid-container"];

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown side navigation variant: ${variant}`);
  return Twig.twig({ path: template, async: false, rethrow: true }).render(
    JSON.parse(await readFile(content[variant], "utf8")),
  );
}

/**
 * The links are integration targets with placeholder hrefs, so a consumer
 * records each activation by the link's position among the side navigation's
 * links instead of navigating. Labels repeat, so the position identifies it.
 */
const consumerScript = `
  window.sidenavClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-sidenav a');
    if (link) window.sidenavClicks.push([...document.querySelectorAll('.usa-sidenav a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a named navigation landmark holding a
 * list of three links, the second marked as the current page with
 * aria-current and holding a list of three child links. It shows how the
 * screen reader in this runner announces an ordinary navigation list, a
 * nested list and a current page before any USWDS markup or styling is
 * involved.
 */
const probeChild = `<li><a href="#probe-child">Probe child link</a></li>`;
const probeMarkup = `<nav aria-label="Reader probe"><ul><li><a href="#probe-first">Probe first link</a></li><li><a href="#probe-current" aria-current="page">Probe current link</a><ul>${probeChild.repeat(3)}</ul></li><li><a href="#probe-last">Probe last link</a></li></ul></nav>`;

/**
 * The `grid-container` integration is a consumer example: the three-levels
 * story in a USWDS grid container, as a site lays out a page. Below the
 * tablet breakpoint _usa-sidenav.scss gives `.grid-container .usa-sidenav`
 * negative side margins that cancel the container's padding. The shared
 * shell pads and caps <main>, which would keep that bleed off the viewport's
 * edges, so this page is a plain USWDS page: built CSS and JS, the grid
 * container and the sentinels a Tab walk starts from.
 */
function gridContainerPage(markup, searchParams) {
  if (searchParams.has("theme") || searchParams.has("layout"))
    throw new Error(
      "The side-navigation grid-container page has no theme or layout",
    );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Side navigation grid container accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"></head><body><main id="main-content"><div class="grid-container"><h1>Side navigation in a grid container</h1><button id="before-side-navigation" type="button">Before side navigations</button>${markup}<button id="after-side-navigation" type="button">After side navigations</button></div></main><script src="/assets/js/uswds.min.js"></script></body></html>`;
}

/**
 * The stories and the probe sit in the shared shell's plain layout. Its
 * sentinels read "Before side navigations" and "After side navigations".
 */
const storyShell = sharedShell({
  name: "side-navigation",
  title: "Side navigation accessibility test",
  heading: "Side navigation test",
  plural: "side navigations",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript,
});

const page = ({ markup, bare, pageLevel }, searchParams) =>
  pageLevel
    ? gridContainerPage(markup, searchParams)
    : storyShell({ markup, bare }, searchParams);

export function startFixtureServer() {
  return startServer({
    name: "side-navigation",
    shell: page,
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/")
        return variant === "grid-container"
          ? { markup: await rawMarkupFor("three-levels"), pageLevel: true }
          : { markup: await rawMarkupFor(variant) };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
