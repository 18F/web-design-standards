import Twig from "twig";
import { readFile } from "node:fs/promises";
import {
  runFixtureServerCli,
  sharedShell,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/** The component's actual Twig file. Its markup is never repaired here. */
const template = "packages/usa-breadcrumb/src/usa-breadcrumb.twig";

/**
 * The RDFa example USWDS ships beside the stories for sites that add
 * schema.org breadcrumb metadata. It takes no data.
 */
const metadataTemplate =
  "packages/usa-breadcrumb/src/metadata/usa-breadcrumb--metadata.twig";

/**
 * The data of the Twig default and of each shipped story. The stories give
 * each example its own landmark name by appending commas to "Breadcrumbs".
 */
const content = {
  default: "packages/usa-breadcrumb/src/content/usa-breadcrumb.json",
  truncate: "packages/usa-breadcrumb/src/content/usa-breadcrumb--truncate.json",
};
export const variants = Object.keys(content);
export const integrations = ["metadata"];

/** The markup of a variant or of the metadata template, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (variant === "metadata")
    return Twig.twig({
      path: metadataTemplate,
      async: false,
      rethrow: true,
    }).render({});
  if (!Object.hasOwn(content, variant))
    throw new Error(`Unknown breadcrumb variant: ${variant}`);
  return Twig.twig({ path: template, async: false, rethrow: true }).render(
    JSON.parse(await readFile(content[variant], "utf8")),
  );
}

/**
 * The links are integration targets: the stories leave every href empty and
 * the metadata template uses `javascript:void(0);`, so a consumer records
 * each activation by the link's position among the breadcrumb's links and
 * cancels the navigation, which would otherwise reload the page.
 */
const consumerScript = `
  window.breadcrumbClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-breadcrumb a');
    if (!link) return;
    event.preventDefault();
    window.breadcrumbClicks.push([...document.querySelectorAll('.usa-breadcrumb a')].indexOf(link));
  }, true);`;

/**
 * A bare page without USWDS assets: a named navigation landmark holding an
 * ordered list of four items, three links and a last item, "Probe
 * destination", marked as the current page with aria-current. It shows how
 * the screen reader in this runner announces an ordinary breadcrumb trail
 * before any USWDS markup or styling is involved. The last item's text never
 * contains the words of the current state.
 */
const probeLink = (label) => `<li><a href="#probe">${label}</a></li>`;
const probeMarkup = `<nav aria-label="Reader probe"><ol>${probeLink("Probe first link")}${probeLink("Probe second link")}${probeLink("Probe third link")}<li aria-current="page"><span>Probe destination</span></li></ol></nav>`;

/**
 * The stories, the metadata integration and the probe sit in the shared
 * shell's plain layout. Its sentinels read "Before breadcrumbs" and "After
 * breadcrumbs".
 */
const shell = sharedShell({
  name: "breadcrumb",
  title: "Breadcrumb accessibility test",
  heading: "Breadcrumb test",
  plural: "breadcrumbs",
  hasTheme: false,
  exampleClass: () => "",
  consumerScript,
});

export function startFixtureServer() {
  return startServer({
    name: "breadcrumb",
    shell,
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
